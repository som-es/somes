use std::{error::Error, fs::File, net::SocketAddr, path::PathBuf, time::Duration};

use crate::redis_db::{AT_DB, EU_DB, MCP_DB, RedisHandle};
use crate::{AppState, IS_PROD, routes::*};
use crate::{
    HTTP_PORT, HTTPS_PORT, MEILISEARCH_SECRET, MEILISEARCH_URL, PRIVATE_KEY_PATH, PUBLIC_KEY_PATH,
    Ports, REDIS_DB, meilisearch::update_meilisearch_indices, redirect_http_to_https, reset_cache,
    routes::save_email_route, update_caches,
};
use axum::response::IntoResponse;
use axum::{
    Extension, Router,
    http::{self, HeaderValue},
    routing::{any, get},
};
use axum_server::tls_rustls::RustlsConfig;
use combx::Parliament;
use combx::with_data::unique_topics::TopicsMapper;
use log::info;
use reqwest::StatusCode;
use somes_common_lib::*;
use sqlx::{
    PgPool,
    postgres::{PgConnectOptions, PgPoolOptions},
};
use tokio::{net::TcpListener, time::sleep};
use tower::ServiceBuilder;
use tower_http::{
    compression::CompressionLayer, cors::AllowOrigin, cors::CorsLayer,
    decompression::RequestDecompressionLayer, services::ServeDir,
};
use utoipa::OpenApi;
use utoipa_axum::{router::OpenApiRouter, routes};
use utoipa_swagger_ui::SwaggerUi;
use views::{create_composite_types, create_views};

use crate::openapi::ApiDoc;

type ServerResult<T> = Result<T, Box<dyn Error + Send + Sync>>;

const DEFAULT_ALLOWED_ORIGINS: [&str; 2] = ["https://somes.at", "https://www.somes.at"];
const ASSET_REFRESH_DELAY: Duration = Duration::from_secs(19_000);

fn allowed_cors_origin() -> AllowOrigin {
    if !*IS_PROD {
        return AllowOrigin::any();
    }

    match std::env::var("CORS_ALLOWED_ORIGINS") {
        Ok(origins) => {
            let origins = origins
                .split(',')
                .filter_map(|origin| origin.trim().parse::<HeaderValue>().ok())
                .collect::<Vec<_>>();

            (!origins.is_empty())
                .then(|| AllowOrigin::list(origins))
                .unwrap_or_else(default_allowed_origins)
        }
        Err(_) => default_allowed_origins(),
    }
}

fn default_allowed_origins() -> AllowOrigin {
    AllowOrigin::list(DEFAULT_ALLOWED_ORIGINS.map(HeaderValue::from_static))
}

fn connect_redis(db_id: u32) -> ServerResult<redis::Client> {
    let client = redis::Client::open(format!("{}{}", REDIS_DB.as_str(), db_id))?;
    client.get_connection()?;
    if reset_cache() || *IS_PROD {
        let mut con = client.get_connection()?;
        redis::cmd("FLUSHALL").query::<()>(&mut con)?;
    }
    info!(
        "Established redis database connection to {}.",
        REDIS_DB.as_str()
    );
    Ok(client)
}

async fn connect_dataservice(env_key: &str) -> ServerResult<PgPool> {
    let dataservice_url = std::env::var(env_key)?;
    log::info!(
        "Connecting to database {} ({env_key})",
        dataservice_url.split("@").last().unwrap_or_default()
    );

    let statement_timeout =
        std::env::var("DB_STATEMENT_TIMEOUT").unwrap_or_else(|_| "60s".to_string());
    let connect_options = dataservice_url
        .parse::<PgConnectOptions>()?
        .options([("statement_timeout", statement_timeout.as_str())]);

    let pool = PgPoolOptions::new()
        .max_connections(20)
        .connect_with(connect_options)
        .await?;

    log::info!("Established postgresql connection ({env_key})");
    Ok(pool)
}

async fn maybe_update_views(dataservice_sqlx_pool: &PgPool) -> ServerResult<()> {
    if std::env::var("UPDATE_VIEWS").unwrap_or_else(|_| "false".to_string()) != "true" {
        return Ok(());
    }

    let mut tx = dataservice_sqlx_pool.begin().await?;
    sqlx::query("SET LOCAL statement_timeout = 0")
        .execute(&mut *tx)
        .await?;
    if let Err(e) = create_composite_types(&mut tx, true).await {
        log::error!("Cannot create composite types: {e:?}");
    }
    if let Err(e) = create_views(&mut tx, true).await {
        log::error!("Cannot create views: {e:?}");
    }
    tx.commit().await?;
    Ok(())
}

fn spawn_asset_refresh(pg_pool: PgPool) {
    tokio::task::spawn(async move {
        if tokio::fs::try_exists("assets").await.unwrap_or_default() {
            sleep(ASSET_REFRESH_DELAY).await;
        }
        if let Err(e) = update_delegate_assets(&pg_pool).await {
            log::error!("Could not download assets {e:?}");
        }
        sleep(ASSET_REFRESH_DELAY).await;
    });
}

fn spawn_search_refresh(app_state: AppState) {
    tokio::task::spawn(async move {
        let inner_redis_client = app_state.redis.client.clone();
        let inner_pool = app_state.dataservice_sqlx_pool.clone();
        tokio::task::spawn(
            crate::update_session_activity::update_session_activity_cache(
                inner_redis_client,
                inner_pool,
            ),
        );

        let inner_redis_client = app_state.eu_redis.client.clone();
        let inner_pool = app_state.eu_dataservice_sqlx_pool.clone();
        tokio::task::spawn(
            crate::update_session_activity::update_session_activity_cache(
                inner_redis_client,
                inner_pool,
            ),
        );
        // This function blocks in production so streamed updates do not invalidate in-flight fetches
        // and leave Meilisearch with outdated indices.
        update_meilisearch_indices(&app_state).await;

        if *IS_PROD {
            update_caches(
                &app_state.redis.client,
                &app_state.dataservice_sqlx_pool,
                &app_state.meilisearch_client,
            );
        }
    });
}

fn parliament_router() -> OpenApiRouter<AppState> {
    OpenApiRouter::new()
        .routes(routes!(parties_route))
        .routes(routes!(parties_at_gp_route))
        .routes(routes!(parties_per_gp_route))
        .routes(routes!(coalition_parties_per_gp_route))
        .routes(routes!(departments))
        .routes(routes!(departments_per_gp))
        .routes(routes!(all_gps_route))
        .routes(routes!(seats_route))
        .routes(routes!(topics_route))
        .routes(routes!(eurovoc_topics_route))
        .route(AI_CHAT_WS, any(ai_chat_ws_handler_route))
        .routes(routes!(next_plenar_date_route))
        .routes(routes!(plenar_dates_route))
        .routes(routes!(plenary_sessions_per_gp_route))
        .routes(routes!(orientation_questions_route))
        .routes(routes!(save_email_route))
        .nest("/v1/statistics", create_statistics_router())
        .nest("/v1/delegates", create_delegates_router())
        .nest("/v1/gov_proposals", create_gov_proposals_router())
        .nest("/v1/decrees", create_decrees_router())
        .nest("/v1/user", create_user_router())
        .nest("/v1/vote_results", create_vote_results_router())
        .nest("/v1/events", create_events_router())
        .nest("/v1/speeches", create_speeches_router())
        .nest("/v1/volksbg", create_volksbg_router())
        .nest("/v1/sitemap", create_sitemap_router())
}

fn api_router() -> OpenApiRouter<AppState> {
    OpenApiRouter::new()
        .route("/oauth/{provider}", get(start_oauth))
        .route("/oauth/{provider}/callback", get(oauth_callback))
        .routes(routes!(walo_questions_route))
        .routes(routes!(get_all_quizzes_route))
        .routes(routes!(add_quiz_route))
        .route(QUIZ_ROOM, any(join_quiz_room_route))
        .nest_service("/assets", ServeDir::new("assets"))
        .nest("/at", parliament_router().layer(Extension(Parliament::At)))
        .nest("/eu", parliament_router().layer(Extension(Parliament::Eu)))
}

async fn handler_404() -> impl IntoResponse {
    (StatusCode::NOT_FOUND, "route not found")
}

fn api_routes() -> (Router<AppState>, utoipa::openapi::OpenApi) {
    let (router, mut openapi) = OpenApiRouter::with_openapi(ApiDoc::openapi())
        .nest("/api", api_router())
        .split_for_parts();
    crate::openapi::disambiguate(&mut openapi);
    (router, openapi)
}

pub fn openapi_document() -> utoipa::openapi::OpenApi {
    api_routes().1
}

fn app_router(state: AppState) -> Router {
    let (router, openapi) = api_routes();

    router
        .merge(SwaggerUi::new("/swagger-ui").url("/api-docs/openapi.json", openapi))
        .fallback(handler_404)
        .layer(
            CorsLayer::new()
                .allow_origin(allowed_cors_origin())
                .allow_methods([
                    http::Method::GET,
                    http::Method::POST,
                    http::Method::DELETE,
                    http::Method::PUT,
                    http::Method::PATCH,
                ])
                .allow_headers([
                    http::header::CONTENT_TYPE,
                    http::header::AUTHORIZATION,
                    http::header::ACCEPT_ENCODING,
                ]),
        )
        .layer(
            ServiceBuilder::new()
                .layer(RequestDecompressionLayer::new())
                .layer(CompressionLayer::new()),
        )
        .with_state(state)
}

async fn serve_plain(addr: SocketAddr, app: Router) -> ServerResult<()> {
    info!("Binding API on {addr}");
    let listener = TcpListener::bind(&addr).await?;

    info!("Now listening..");
    axum::serve(
        listener,
        app.into_make_service_with_connect_info::<SocketAddr>(),
    )
    .await?;
    Ok(())
}

async fn serve_tls(addr: SocketAddr, config: RustlsConfig, app: Router) -> ServerResult<()> {
    let ports = Ports {
        http: HTTP_PORT.parse()?,
        https: HTTPS_PORT.parse()?,
    };
    let mut sock_addr = addr;
    tokio::spawn(redirect_http_to_https(ports, sock_addr));

    sock_addr.set_port(ports.https);

    info!("Binding API on {sock_addr}");
    axum_server::bind_rustls(sock_addr, config)
        .serve(app.into_make_service_with_connect_info::<SocketAddr>())
        .await?;
    Ok(())
}

pub async fn serve(addr: SocketAddr) -> ServerResult<()> {
    let redis = RedisHandle::new(connect_redis(AT_DB)?).await?;
    let eu_redis = RedisHandle::new(connect_redis(EU_DB)?).await?;
    let mcp_redis = RedisHandle::new(connect_redis(MCP_DB)?).await?;
    let dataservice_sqlx_pool = connect_dataservice("DATASERVICE_URL").await?;
    let eu_dataservice_sqlx_pool = connect_dataservice("EU_DATASERVICE_URL").await?;

    let meilisearch_client = meilisearch_sdk::client::Client::new(
        MEILISEARCH_URL.as_str(),
        Some(MEILISEARCH_SECRET.as_str()),
    )?;

    let topics_mapper = TopicsMapper::new(&dataservice_sqlx_pool).await?;

    let state = AppState::new(
        redis.clone(),
        eu_redis.clone(),
        mcp_redis,
        dataservice_sqlx_pool.clone(),
        eu_dataservice_sqlx_pool.clone(),
        meilisearch_client.clone(),
        topics_mapper,
    );

    spawn_asset_refresh(dataservice_sqlx_pool.clone());
    maybe_update_views(&dataservice_sqlx_pool).await?;

    crate::refresh_views(&dataservice_sqlx_pool, &state.redis.client);
    crate::refresh_views(&eu_dataservice_sqlx_pool, &state.eu_redis.client);

    spawn_search_refresh(state.clone());

    let config = RustlsConfig::from_pem_file(
        PathBuf::from(PUBLIC_KEY_PATH.as_str()),
        PathBuf::from(PRIVATE_KEY_PATH.as_str()),
    )
    .await;

    let app = app_router(state);

    if std::env::var("SOMES_DEBUG").unwrap_or_default() == "DEBUG" {
        return serve_plain(addr, app).await;
    }

    match config {
        Ok(config) => serve_tls(addr, config, app).await,
        Err(_) => serve_plain(addr, app).await,
    }
}

async fn update_delegate_assets(pg_pool: &sqlx::Pool<sqlx::Postgres>) -> ServerResult<()> {
    let _ = tokio::fs::create_dir("assets").await;

    let img_urls = sqlx::query!("select id, image_url from delegates where image_url is not null")
        .fetch_all(pg_pool)
        .await?;

    tokio::task::spawn_blocking(move || {
        let client = reqwest::blocking::Client::new();
        for img_url in img_urls {
            let Some(image_url) = img_url.image_url else {
                continue;
            };
            let Ok(mut res) = client.get(&image_url).send() else {
                log::warn!("Could not download delegate asset from {image_url}");
                continue;
            };

            let path = format!("assets/{}.jpg", img_url.id);
            let Ok(mut file) = File::create(&path) else {
                log::warn!("Could not create delegate asset file {path}");
                continue;
            };
            if let Err(e) = res.copy_to(&mut file) {
                log::warn!("Could not save delegate asset {path}: {e:?}");
            }
        }
    })
    .await?;

    Ok(())
}
