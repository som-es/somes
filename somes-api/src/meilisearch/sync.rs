use std::collections::{HashMap, HashSet};

use combx::{Index, Parliament};
use meilisearch_sdk::{
    client::Client, documents::DocumentsQuery, errors::Error, settings::Settings,
};
use redis::{AsyncCommands, aio::ConnectionManager};
use serde::Serialize;
use serde_json::Value;
use sha2::{Digest, Sha256};

use super::{
    swap::{delete_documents, index_exists, rebuild_index_via_swap, upload_documents},
    update_time::update_update_time_of_index,
};

const UNHASHED_FIELD: &str = "updated_at";
const LIVE_IDS_PAGE_SIZE: usize = 10_000;

pub(crate) struct IndexSync<'a, T> {
    pub index: Index,
    pub settings: Settings,
    pub documents: &'a [T],
    pub primary_key: &'a str,
    pub batch_size: usize,
    pub protected_ids: HashSet<String>,
}

#[derive(Debug, Default, PartialEq)]
struct SyncPlan {
    upload: Vec<usize>,
    delete: Vec<String>,
}

fn hash(value: &impl Serialize) -> serde_json::Result<String> {
    Ok(hex::encode(Sha256::digest(serde_json::to_vec(value)?)))
}

fn remove_unhashed_fields(value: &mut Value) {
    match value {
        Value::Object(map) => {
            map.remove(UNHASHED_FIELD);
            map.values_mut().for_each(remove_unhashed_fields);
        }
        Value::Array(values) => values.iter_mut().for_each(remove_unhashed_fields),
        _ => {}
    }
}

fn document_id(document: &Value, primary_key: &str) -> Option<String> {
    match primary_key
        .split('.')
        .try_fold(document, |value, key| value.get(key))?
    {
        Value::String(id) => Some(id.clone()),
        Value::Number(id) => Some(id.to_string()),
        _ => None,
    }
}

fn fingerprint(
    document: &impl Serialize,
    primary_key: &str,
) -> Result<(String, String), Box<dyn std::error::Error>> {
    let mut document = serde_json::to_value(document)?;
    let id = document_id(&document, primary_key)
        .ok_or_else(|| format!("document without primary key {primary_key}"))?;
    remove_unhashed_fields(&mut document);
    Ok((id, hash(&document)?))
}

fn plan_sync(
    fingerprints: &[(String, String)],
    stored_hashes: &HashMap<String, String>,
    live_ids: &HashSet<String>,
    protected_ids: &HashSet<String>,
) -> SyncPlan {
    let current_ids = fingerprints
        .iter()
        .map(|(id, _)| id)
        .collect::<HashSet<_>>();

    SyncPlan {
        upload: fingerprints
            .iter()
            .enumerate()
            .filter(|(_, (id, hash))| !live_ids.contains(id) || stored_hashes.get(id) != Some(hash))
            .map(|(position, _)| position)
            .collect(),
        delete: live_ids
            .iter()
            .filter(|id| !current_ids.contains(id) && !protected_ids.contains(*id))
            .cloned()
            .collect(),
    }
}

async fn fetch_live_ids(
    client: &Client,
    index: &str,
    primary_key: &str,
) -> Result<HashSet<String>, Error> {
    let index = client.index(index);
    let mut ids = HashSet::new();

    for page in 0.. {
        let documents = DocumentsQuery::new(&index)
            .with_fields([primary_key])
            .with_offset(page * LIVE_IDS_PAGE_SIZE)
            .with_limit(LIVE_IDS_PAGE_SIZE)
            .execute::<Value>()
            .await?
            .results;

        ids.extend(
            documents
                .iter()
                .filter_map(|document| document_id(document, primary_key)),
        );
        if documents.len() < LIVE_IDS_PAGE_SIZE {
            break;
        }
    }
    Ok(ids)
}

pub(crate) async fn sync_index<T: Serialize + Send + Sync>(
    client: &Client,
    redis_con: &mut ConnectionManager,
    parliament: Parliament,
    sync: IndexSync<'_, T>,
) -> Result<(), Box<dyn std::error::Error>> {
    let IndexSync {
        index,
        settings,
        documents,
        primary_key,
        batch_size,
        protected_ids,
    } = sync;

    let uid = index.uid(parliament);
    let hashes_key = format!("meilisearch_sync/{uid}/hashes");
    let settings_key = format!("meilisearch_sync/{uid}/settings");

    let settings_hash = hash(&settings)?;
    let fingerprints = documents
        .iter()
        .map(|document| fingerprint(document, primary_key))
        .collect::<Result<Vec<_>, _>>()?;

    let stored_settings_hash: Option<String> = redis_con.get(&settings_key).await?;
    let needs_rebuild = stored_settings_hash.as_ref() != Some(&settings_hash)
        || !index_exists(client, &uid).await?;

    if needs_rebuild {
        log::info!("Rebuilding {uid} with {} documents", documents.len());
        rebuild_index_via_swap(client, &uid, &settings, documents, primary_key, batch_size).await?;

        let _: () = redis_con.del(&hashes_key).await?;
        if !fingerprints.is_empty() {
            let _: () = redis_con.hset_multiple(&hashes_key, &fingerprints).await?;
        }
        let _: () = redis_con.set(&settings_key, &settings_hash).await?;
    } else {
        let stored_hashes: HashMap<String, String> = redis_con.hgetall(&hashes_key).await?;
        let live_ids = fetch_live_ids(client, &uid, primary_key).await?;
        let plan = plan_sync(&fingerprints, &stored_hashes, &live_ids, &protected_ids);

        if !plan.delete.is_empty() {
            log::info!("Deleting {} documents from {uid}", plan.delete.len());
            delete_documents(client, &uid, &plan.delete).await?;
            let _: () = redis_con.hdel(&hashes_key, &plan.delete).await?;
        }

        if !plan.upload.is_empty() {
            log::info!(
                "Uploading {} of {} documents to {uid}",
                plan.upload.len(),
                documents.len()
            );
            let changed = plan
                .upload
                .iter()
                .map(|&position| &documents[position])
                .collect::<Vec<_>>();
            upload_documents(client, &uid, &changed, primary_key, batch_size).await?;

            let changed_hashes = plan
                .upload
                .iter()
                .map(|&position| &fingerprints[position])
                .cloned()
                .collect::<Vec<_>>();
            let _: () = redis_con
                .hset_multiple(&hashes_key, &changed_hashes)
                .await?;
        }
    }

    update_update_time_of_index(redis_con, parliament, &index).await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use std::collections::{HashMap, HashSet};

    use serde_json::json;

    use super::{SyncPlan, fingerprint, plan_sync};

    fn ids(ids: &[&str]) -> HashSet<String> {
        ids.iter().map(|id| id.to_string()).collect()
    }

    fn pairs(pairs: &[(&str, &str)]) -> Vec<(String, String)> {
        pairs
            .iter()
            .map(|(id, hash)| (id.to_string(), hash.to_string()))
            .collect()
    }

    fn stored(entries: &[(&str, &str)]) -> HashMap<String, String> {
        pairs(entries).into_iter().collect()
    }

    #[test]
    fn unchanged_documents_are_left_alone() {
        let plan = plan_sync(
            &pairs(&[("1", "a"), ("2", "b")]),
            &stored(&[("1", "a"), ("2", "b")]),
            &ids(&["1", "2"]),
            &ids(&[]),
        );
        assert_eq!(plan, SyncPlan::default());
    }

    #[test]
    fn new_changed_and_missing_documents_are_uploaded() {
        let plan = plan_sync(
            &pairs(&[("1", "a"), ("2", "new"), ("3", "c"), ("4", "d")]),
            &stored(&[("1", "a"), ("2", "b"), ("4", "d")]),
            &ids(&["1", "2"]),
            &ids(&[]),
        );
        assert_eq!(plan.upload, vec![1, 2, 3]);
        assert!(plan.delete.is_empty());
    }

    #[test]
    fn documents_missing_from_the_database_are_deleted() {
        let plan = plan_sync(
            &pairs(&[("1", "a")]),
            &stored(&[("1", "a"), ("2", "b")]),
            &ids(&["1", "2", "3"]),
            &ids(&["1", "3"]),
        );
        assert!(plan.upload.is_empty());
        assert_eq!(plan.delete, vec!["2".to_string()]);
    }

    #[test]
    fn nested_update_timestamps_do_not_change_the_hash() {
        let document = |title: &str, updated_at: &str| {
            json!({
                "decree": { "ris_id": "BGBLA_1", "title": title, "updated_at": updated_at },
                "delegate": { "mandates": [{ "updated_at": updated_at }] }
            })
        };
        let old = fingerprint(&document("a", "2026-01-01"), "decree.ris_id").unwrap();
        let rescraped = fingerprint(&document("a", "2026-12-30"), "decree.ris_id").unwrap();
        let edited = fingerprint(&document("b", "2026-01-01"), "decree.ris_id").unwrap();

        assert_eq!(old.0, "BGBLA_1");
        assert_eq!(old, rescraped);
        assert_ne!(old.1, edited.1);
    }

    #[test]
    fn numeric_ids_are_supported_and_missing_ids_are_rejected() {
        assert_eq!(fingerprint(&json!({ "id": 7 }), "id").unwrap().0, "7");
        assert!(fingerprint(&json!({ "title": "a" }), "id").is_err());
    }
}
