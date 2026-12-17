use combx::{DelegateMatch, Interjection};
use serde::{Deserialize, Serialize};
use sqlx::PgPool;
use utoipa::ToSchema;

#[derive(ToSchema, Debug, Deserialize, Serialize)]
pub struct InterjectionsWithMaxPage {
    pub interjections: Vec<Interjection>,
    pub entry_count: i64,
    pub max_page: i64,
}

pub async fn extract_interjections_made_by_delegate(
    delegate_id: i32,
    page: i64,
    page_elements: i64,
    pg_pool: &PgPool,
) -> sqlx::Result<InterjectionsWithMaxPage> {
    let all_interjections_count = sqlx::query_scalar!(
        r#"select COUNT(*) as "count!" from interjections i

        INNER JOIN delegate_matching dm
            ON dm.id = i.delegate_matching_id
        where interjector_delegate_id = $1 and dm.similiarity_score <= 100
        "#,
        delegate_id
    )
    .fetch_one(pg_pool)
    .await?;

    let interjections = sqlx::query_as!(
        Interjection,
        r#"
            SELECT
                i.interjection_text,
                i.interjector_delegate_id,
                i.plenar_speech_id,
                i.rel_start_idx,
                i.rel_end_idx,
                s.delegate_id as speaker_delegate_id,
                raw_data_created_at as "date!",
                ROW(
                    dm.similiarity_score,
                    dm.searched_with,
                    dm.matched_with,
                    dm.delegate_id,
                    dm.manually_matched
                )::delegate_match as "delegate_match!: DelegateMatch"
            FROM interjections i
            INNER JOIN delegate_matching dm
                ON dm.id = i.delegate_matching_id
            INNER JOIN plenar_speeches s on s.id = i.plenar_speech_id
            INNER JOIN debates on debates.id = s.debate_id
            INNER JOIN plenar_infos pi on pi.id = debates.plenar_id
            WHERE i.interjector_delegate_id = $1 and dm.similiarity_score <= 100
            ORDER BY pi.raw_data_created_at DESC, i.id
            OFFSET $2 LIMIT $3
        "#,
        delegate_id,
        page * page_elements,
        page_elements
    )
    .fetch_all(pg_pool)
    .await?;
    Ok(InterjectionsWithMaxPage {
        interjections,
        entry_count: all_interjections_count,
        max_page: (all_interjections_count as f64 / page_elements as f64).ceil() as i64,
    })
}

pub async fn extract_interjections_received_by_delegate(
    delegate_id: i32,
    page: i64,
    page_elements: i64,
    pg_pool: &PgPool,
) -> sqlx::Result<InterjectionsWithMaxPage> {
    let all_interjections_count = sqlx::query_scalar!(
        r#"select COUNT(*) as "count!" from interjections i
            INNER JOIN plenar_speeches s on s.id = i.plenar_speech_id

            INNER JOIN delegate_matching dm
                ON dm.id = i.delegate_matching_id
            WHERE s.delegate_id = $1 and dm.similiarity_score <= 7
            "#,
        delegate_id
    )
    .fetch_one(pg_pool)
    .await?;

    let interjections = sqlx::query_as!(
        Interjection,
        r#"
            SELECT
                i.interjection_text,
                i.interjector_delegate_id,
                i.plenar_speech_id,
                i.rel_start_idx,
                i.rel_end_idx,
                raw_data_created_at as "date!",
                s.delegate_id as speaker_delegate_id,
                ROW(
                    dm.similiarity_score,
                    dm.searched_with,
                    dm.matched_with,
                    dm.delegate_id,
                    dm.manually_matched
                )::delegate_match as "delegate_match!: DelegateMatch"
            FROM interjections i
            INNER JOIN delegate_matching dm
                ON dm.id = i.delegate_matching_id
            INNER JOIN plenar_speeches s on s.id = i.plenar_speech_id
            INNER JOIN debates on debates.id = s.debate_id
            INNER JOIN plenar_infos pi on pi.id = debates.plenar_id
            WHERE s.delegate_id = $1 and dm.similiarity_score <= 7
            ORDER BY  pi.raw_data_created_at DESC, i.id
            OFFSET $2 LIMIT $3
        "#,
        delegate_id,
        page * page_elements,
        page_elements
    )
    .fetch_all(pg_pool)
    .await?;

    Ok(InterjectionsWithMaxPage {
        interjections,
        entry_count: all_interjections_count,
        max_page: (all_interjections_count as f64 / page_elements as f64).ceil() as i64,
    })
}
