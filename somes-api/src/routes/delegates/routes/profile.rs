use axum::{Json, extract::Query};
use serde::{Deserialize, Serialize};
use somes_common_lib::DelegateById;
use utoipa::ToSchema;

use crate::{
    PgPoolConnection, RedisConnection, get_json_cache,
    routes::{
        DelegateError, DelegateProfileAverages, DelegateProfilePeriod, extract_profile_averages,
        extract_profile_periods_by_delegate,
    },
    set_json_cache,
};

#[derive(ToSchema, Debug, Deserialize, Serialize)]
pub struct DelegateProfile {
    pub periods: Vec<DelegateProfilePeriod>,
    pub averages: Vec<DelegateProfileAverages>,
}

#[utoipa::path(
    get,
    path = "/profile",
    tag = "delegates",
    params(DelegateById),
    responses(
        (status = 200, description = "Per legislative period activity of a delegate and the averages of all delegates in office for the whole period", body = DelegateProfile),
    )
)]
pub async fn delegate_profile_route(
    RedisConnection(mut redis_con): RedisConnection,
    PgPoolConnection(pg): PgPoolConnection,
    Query(delegate_by_id): Query<DelegateById>,
) -> Result<Json<DelegateProfile>, DelegateError> {
    let periods = extract_profile_periods_by_delegate(delegate_by_id.delegate_id, &pg).await?;

    let key = "delegates/profile/averages";
    let averages = match get_json_cache::<Vec<DelegateProfileAverages>>(&mut redis_con, key).await {
        Some(averages) => averages,
        None => {
            let averages = extract_profile_averages(&pg).await?;
            set_json_cache(&mut redis_con, key, &averages).await;
            averages
        }
    };

    Ok(Json(DelegateProfile { periods, averages }))
}
