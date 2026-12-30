use std::collections::HashSet;

use combx::{Index, Parliament};
use common_scrapes::language::Language;
use meilisearch_sdk::client::Client;
use redis::aio::ConnectionManager;

use super::{
    index_settings,
    sync::{IndexSync, sync_index},
};
use crate::routes::{db::fetch_public_questions, models::PublicDelegateQuestionFilter};

pub async fn update_delegate_questions_meilisearch_index(
    parliament: Parliament,
    pg_pool: &sqlx::Pool<sqlx::Postgres>,
    redis_con: &mut ConnectionManager,
    client: &Client,
    is_silent: bool,
) -> Result<(), Box<dyn std::error::Error>> {
    let filterable_fields = PublicDelegateQuestionFilter::filterable_fields()
        .into_iter()
        .map(|field| field.to_string())
        .collect::<Vec<String>>();

    if !is_silent {
        log::info!("Fetching all delegate questions..");
    }
    let language = match parliament {
        Parliament::At => Language::De,
        Parliament::Eu => Language::En,
    };

    let all_delegate_questions = fetch_public_questions(pg_pool, None, language).await?;

    if !is_silent {
        log::info!("Fetched all delegate questions");
    }

    let settings = index_settings(
        &filterable_fields
            .iter()
            .map(String::as_str)
            .collect::<Vec<&str>>(),
        &["created_at"],
    );

    sync_index(
        client,
        redis_con,
        parliament,
        IndexSync {
            index: Index::DelegateQuestions,
            settings,
            documents: &all_delegate_questions,
            primary_key: "id",
            batch_size: 1000,
            protected_ids: HashSet::new(),
        },
    )
    .await?;

    if !is_silent {
        log::info!("Synced delegate_questions");
    }
    Ok(())
}
