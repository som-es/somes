use std::collections::HashSet;

use combx::{CombinedData, DelegateFilter, Index, OptionalVoteResult, Parliament};
use meilisearch_sdk::client::Client;

use redis::aio::ConnectionManager;

use super::{
    index_settings,
    sync::{IndexSync, sync_index},
};
use crate::routes::all_delegates;

pub async fn update_delegates_meilisearch_index(
    parliament: Parliament,
    pg_pool: &sqlx::Pool<sqlx::Postgres>,
    redis_con: &mut ConnectionManager,
    client: &Client,
) -> Result<(), Box<dyn std::error::Error>> {
    log::info!("Fetching all delegates..");
    let all_delegates = all_delegates(pg_pool).await?;
    log::info!("Fetched all delegates");

    let filterable_fields = DelegateFilter::filterable_fields()
        .into_iter()
        .map(|field| field.to_string())
        .collect::<Vec<String>>();

    let settings = index_settings(
        &filterable_fields
            .iter()
            .map(String::as_str)
            .collect::<Vec<&str>>(),
        &["name", "birthdate", "decree.mandates.start_date"],
    );

    sync_index(
        client,
        redis_con,
        parliament,
        IndexSync {
            index: Index::Delegates,
            settings,
            documents: &all_delegates,
            primary_key: OptionalVoteResult::PRIMARY_KEY,
            batch_size: 3000,
            protected_ids: HashSet::new(),
        },
    )
    .await?;

    log::info!("Synced delegates");
    Ok(())
}
