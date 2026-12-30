use std::time::Duration;

use meilisearch_sdk::{
    client::{Client, SwapIndexes},
    errors::{Error, ErrorCode, MeilisearchError},
    settings::Settings,
    task_info::TaskInfo,
};

const MEILISEARCH_TASK_TIMEOUT: Duration = Duration::from_secs(600);
const MEILISEARCH_TASK_POLL_INTERVAL: Duration = Duration::from_millis(200);

pub(crate) async fn index_exists(client: &Client, uid: &str) -> Result<bool, Error> {
    match client.get_index(uid).await {
        Ok(_) => Ok(true),
        Err(Error::Meilisearch(MeilisearchError {
            error_code: ErrorCode::IndexNotFound,
            ..
        })) => Ok(false),
        Err(e) => Err(e), // network error, auth error, etc.
    }
}

async fn wait_for_success(client: &Client, task: TaskInfo) -> Result<(), Error> {
    let task = task
        .wait_for_completion(
            client,
            Some(MEILISEARCH_TASK_POLL_INTERVAL),
            Some(MEILISEARCH_TASK_TIMEOUT),
        )
        .await?;

    if task.is_failure() {
        return Err(task.unwrap_failure().into());
    }
    Ok(())
}

pub(crate) async fn upload_documents<T: serde::Serialize + Send + Sync>(
    client: &Client,
    index: &str,
    documents: &[T],
    primary_key: &str,
    batch_size: usize,
) -> Result<(), Error> {
    let upload_tasks = client
        .index(index)
        .add_documents_in_batches(documents, Some(batch_size), Some(primary_key))
        .await?;

    for task in upload_tasks {
        wait_for_success(client, task).await?;
    }
    Ok(())
}

pub(crate) async fn delete_documents(
    client: &Client,
    index: &str,
    ids: &[String],
) -> Result<(), Error> {
    let task = client.index(index).delete_documents(ids).await?;
    wait_for_success(client, task).await
}

pub(crate) async fn rebuild_index_via_swap<T: serde::Serialize + Send + Sync>(
    client: &Client,
    index: &str,
    settings: &Settings,
    documents: &[T],
    primary_key: &str,
    batch_size: usize,
) -> Result<(), Error> {
    let swap_index = format!("{index}_swap");

    if !index_exists(client, index).await? {
        let task = client.create_index(index, None).await?;
        wait_for_success(client, task).await?;
    }

    if index_exists(client, &swap_index).await? {
        let task = client.delete_index(&swap_index).await?;
        wait_for_success(client, task).await?;
    }

    let task = client.index(&swap_index).set_settings(settings).await?;
    wait_for_success(client, task).await?;

    upload_documents(client, &swap_index, documents, primary_key, batch_size).await?;

    let task = client
        .swap_indexes(&[SwapIndexes {
            indexes: (index.to_string(), swap_index.clone()),
            rename: None,
        }])
        .await?;
    wait_for_success(client, task).await?;

    client.delete_index(&swap_index).await?;

    Ok(())
}
