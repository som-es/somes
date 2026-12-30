use combx::{CombinedData, GovProposal, Index, Parliament};
use meilisearch_sdk::client::Client;
use redis::aio::ConnectionManager;

use super::{
    index_settings,
    sync::{IndexSync, sync_index},
};
use crate::routes::get_all_gov_props;

pub async fn create_or_update_gov_props_meilisearch_index(
    parliament: Parliament,
    pg_pool: &sqlx::Pool<sqlx::Postgres>,
    redis_con: &mut ConnectionManager,
    client: &Client,
) -> Result<(), Box<dyn std::error::Error>> {
    log::info!("Fetching all gov proposals..");
    let all_gov_props = get_all_gov_props(redis_con.clone(), pg_pool).await?;
    log::info!("Fetched all gov proposals");

    let settings = index_settings(
        &["gov_proposal", "delegate"],
        &["gov_proposal.ministrial_proposal.raw_data_created_at"],
    );

    let protected_ids = sqlx::query_scalar!("select id from ministrial_proposals")
        .fetch_all(pg_pool)
        .await?
        .into_iter()
        .map(|id| id.to_string())
        .collect();

    sync_index(
        client,
        redis_con,
        parliament,
        IndexSync {
            index: Index::GovProposals,
            settings,
            documents: &all_gov_props,
            primary_key: GovProposal::PRIMARY_KEY,
            batch_size: 3000,
            protected_ids,
        },
    )
    .await?;

    log::info!("Synced gov proposals");
    Ok(())
}
