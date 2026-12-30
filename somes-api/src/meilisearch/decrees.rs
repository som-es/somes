use std::collections::HashSet;

use combx::{CombinedData, Decree, Index, Parliament};
use meilisearch_sdk::client::Client;
use redis::aio::ConnectionManager;

use super::{
    index_settings,
    sync::{IndexSync, sync_index},
};
use crate::routes::get_all_decrees_sqlx;

pub async fn create_or_update_decrees_meilisearch_index(
    parliament: Parliament,
    pg_pool: &sqlx::Pool<sqlx::Postgres>,
    redis_con: &mut ConnectionManager,
    client: &Client,
) -> Result<(), Box<dyn std::error::Error>> {
    log::info!("Fetching all decrees..");
    let all_decrees = get_all_decrees_sqlx(pg_pool, redis_con.clone()).await?;
    log::info!("Fetched all decrees");

    let settings = index_settings(&["decree", "delegate"], &["decree.publication_date"]);

    sync_index(
        client,
        redis_con,
        parliament,
        IndexSync {
            index: Index::Decrees,
            settings,
            documents: &all_decrees,
            primary_key: Decree::PRIMARY_KEY,
            batch_size: 3000,
            protected_ids: HashSet::new(),
        },
    )
    .await?;

    log::info!("Synced decrees");
    Ok(())
}
