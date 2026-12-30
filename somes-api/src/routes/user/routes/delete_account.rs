use axum::{Json, extract::State};
use sqlx::PgPool;

use super::revoke_mcp_token;
use crate::{AppState, GenericError, McpRedisConnection, jwt::Claims};

const DELETE_USER_DATA: [&str; 7] = [
    "delete from delegate_question_answers where question_id in (select id from delegate_questions where user_id = $1)",
    "delete from delegate_questions where user_id = $1",
    "delete from user_mood where user_id = $1",
    "delete from user_topics where user_id = $1",
    "delete from favo_dels where user_id = $1",
    "delete from favo_legis_inits where user_id = $1",
    "delete from somes_user where id = $1",
];

pub async fn delete_user_sqlx(pg: &PgPool, user_id: i32) -> sqlx::Result<()> {
    let mut tx = pg.begin().await?;
    for statement in DELETE_USER_DATA {
        sqlx::query(statement)
            .bind(user_id)
            .execute(&mut *tx)
            .await?;
    }
    tx.commit().await
}

#[utoipa::path(
    delete,
    path = "/delete",
    tag = "user",
    responses(
        (status = 200, description = "Delete account"),
    )
)]
pub async fn delete_account_route(
    claims: Claims,
    McpRedisConnection(mut mcp_redis): McpRedisConnection,
    State(state): State<AppState>,
) -> Result<Json<()>, GenericError> {
    revoke_mcp_token(&mut mcp_redis, claims.id).await?;
    for pg in [
        &state.eu_dataservice_sqlx_pool,
        &state.dataservice_sqlx_pool,
    ] {
        delete_user_sqlx(pg, claims.id)
            .await
            .map_err(|e| GenericError::SqlFailure(Some(e)))?;
    }
    Ok(Json(()))
}
