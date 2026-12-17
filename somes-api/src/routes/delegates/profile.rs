use chrono::NaiveDate;
use serde::{Deserialize, Serialize};
use sqlx::{PgPool, query_as};
use utoipa::ToSchema;

#[derive(ToSchema, Debug, Clone, Deserialize, Serialize)]
pub struct DelegateProfilePeriod {
    pub gp: String,
    pub full_term: bool,
    pub speech_count: i64,
    pub speech_time: i64,
    pub latest_speech_date: Option<NaiveDate>,
    pub absence_count: i64,
    pub interjection_count: i64,
    pub call_to_order_count: i64,
}

#[derive(ToSchema, Debug, Clone, Deserialize, Serialize)]
pub struct DelegateProfileAverages {
    pub gp: String,
    pub delegate_count: i64,
    pub speech_count: f64,
    pub speech_time: f64,
    pub absence_count: f64,
    pub interjection_count: f64,
    pub call_to_order_count: f64,
}

pub async fn extract_profile_periods_by_delegate(
    delegate_id: i32,
    pg: &PgPool,
) -> sqlx::Result<Vec<DelegateProfilePeriod>> {
    query_as!(
        DelegateProfilePeriod,
        r#"
        WITH periods AS (
            SELECT
                legislative_period AS gp,
                MIN(raw_data_created_at AT TIME ZONE 'Europe/Vienna')::DATE AS start_date,
                MAX(raw_data_created_at AT TIME ZONE 'Europe/Vienna')::DATE AS end_date
            FROM plenar_infos
            WHERE council <> 'BR'
            GROUP BY legislative_period
        ),
        speeches AS (
            SELECT
                pi.legislative_period AS gp,
                COUNT(*) AS speech_count,
                COALESCE(SUM(ps.duration_in_seconds), 0) AS speech_time,
                MAX(pi.raw_data_created_at AT TIME ZONE 'Europe/Vienna')::DATE AS latest_speech_date
            FROM plenar_speeches ps
            INNER JOIN debates ON debates.id = ps.debate_id
            INNER JOIN plenar_infos pi ON pi.id = debates.plenar_id
            WHERE ps.delegate_id = $1
            GROUP BY pi.legislative_period
        ),
        absences_per_gp AS (
            SELECT pi.legislative_period AS gp, COUNT(*) AS absence_count
            FROM absences a
            INNER JOIN plenar_infos pi ON pi.id = a.plenary_session_id
            WHERE a.delegate_id = $1
            GROUP BY pi.legislative_period
        ),
        interjections_per_gp AS (
            SELECT pi.legislative_period AS gp, COUNT(*) AS interjection_count
            FROM interjections i
            INNER JOIN delegate_matching dm ON dm.id = i.delegate_matching_id
            INNER JOIN plenar_speeches ps ON ps.id = i.plenar_speech_id
            INNER JOIN debates ON debates.id = ps.debate_id
            INNER JOIN plenar_infos pi ON pi.id = debates.plenar_id
            WHERE i.interjector_delegate_id = $1 AND dm.similiarity_score <= 100
            GROUP BY pi.legislative_period
        ),
        calls_per_gp AS (
            SELECT pi.legislative_period AS gp, COUNT(*) AS call_to_order_count
            FROM call_to_order cto
            INNER JOIN plenar_infos pi ON pi.id = cto.plenar_id
            WHERE cto.receiver_id = $1
            GROUP BY pi.legislative_period
        )
        SELECT
            p.gp AS "gp!",
            EXISTS (
                SELECT 1 FROM mandates m
                WHERE m.delegate_id = $1
                    AND m.is_nr
                    AND m.start_date <= p.start_date
                    AND (m.end_date IS NULL OR m.end_date >= p.end_date)
            ) AS "full_term!",
            COALESCE(s.speech_count, 0) AS "speech_count!",
            COALESCE(s.speech_time, 0)::BIGINT AS "speech_time!",
            s.latest_speech_date,
            COALESCE(a.absence_count, 0) AS "absence_count!",
            COALESCE(i.interjection_count, 0) AS "interjection_count!",
            COALESCE(c.call_to_order_count, 0) AS "call_to_order_count!"
        FROM periods p
        LEFT JOIN speeches s ON s.gp = p.gp
        LEFT JOIN absences_per_gp a ON a.gp = p.gp
        LEFT JOIN interjections_per_gp i ON i.gp = p.gp
        LEFT JOIN calls_per_gp c ON c.gp = p.gp
        WHERE EXISTS (
            SELECT 1 FROM mandates m
            WHERE m.delegate_id = $1
                AND m.start_date <= p.end_date
                AND (m.end_date IS NULL OR m.end_date >= p.start_date)
        )
            OR s.speech_count IS NOT NULL
            OR a.absence_count IS NOT NULL
            OR i.interjection_count IS NOT NULL
            OR c.call_to_order_count IS NOT NULL
        ORDER BY p.end_date DESC
        "#,
        delegate_id
    )
    .fetch_all(pg)
    .await
}

pub async fn extract_profile_averages(pg: &PgPool) -> sqlx::Result<Vec<DelegateProfileAverages>> {
    query_as!(
        DelegateProfileAverages,
        r#"
        WITH periods AS (
            SELECT
                legislative_period AS gp,
                MIN(raw_data_created_at AT TIME ZONE 'Europe/Vienna')::DATE AS start_date,
                MAX(raw_data_created_at AT TIME ZONE 'Europe/Vienna')::DATE AS end_date
            FROM plenar_infos
            WHERE council <> 'BR'
            GROUP BY legislative_period
        ),
        full_term AS (
            SELECT DISTINCT p.gp, m.delegate_id
            FROM periods p
            INNER JOIN mandates m ON m.is_nr
                AND m.start_date <= p.start_date
                AND (m.end_date IS NULL OR m.end_date >= p.end_date)
        ),
        speeches AS (
            SELECT
                pi.legislative_period AS gp,
                ps.delegate_id,
                COUNT(*) AS speech_count,
                COALESCE(SUM(ps.duration_in_seconds), 0) AS speech_time
            FROM plenar_speeches ps
            INNER JOIN debates ON debates.id = ps.debate_id
            INNER JOIN plenar_infos pi ON pi.id = debates.plenar_id
            GROUP BY pi.legislative_period, ps.delegate_id
        ),
        absences_per_gp AS (
            SELECT pi.legislative_period AS gp, a.delegate_id, COUNT(*) AS absence_count
            FROM absences a
            INNER JOIN plenar_infos pi ON pi.id = a.plenary_session_id
            GROUP BY pi.legislative_period, a.delegate_id
        ),
        interjections_per_gp AS (
            SELECT
                pi.legislative_period AS gp,
                i.interjector_delegate_id AS delegate_id,
                COUNT(*) AS interjection_count
            FROM interjections i
            INNER JOIN delegate_matching dm ON dm.id = i.delegate_matching_id
            INNER JOIN plenar_speeches ps ON ps.id = i.plenar_speech_id
            INNER JOIN debates ON debates.id = ps.debate_id
            INNER JOIN plenar_infos pi ON pi.id = debates.plenar_id
            WHERE dm.similiarity_score <= 100
            GROUP BY pi.legislative_period, i.interjector_delegate_id
        ),
        calls_per_gp AS (
            SELECT pi.legislative_period AS gp, cto.receiver_id AS delegate_id, COUNT(*) AS call_to_order_count
            FROM call_to_order cto
            INNER JOIN plenar_infos pi ON pi.id = cto.plenar_id
            GROUP BY pi.legislative_period, cto.receiver_id
        )
        SELECT
            ft.gp AS "gp!",
            COUNT(*) AS "delegate_count!",
            AVG(COALESCE(s.speech_count, 0))::FLOAT8 AS "speech_count!",
            AVG(COALESCE(s.speech_time, 0))::FLOAT8 AS "speech_time!",
            AVG(COALESCE(a.absence_count, 0))::FLOAT8 AS "absence_count!",
            AVG(COALESCE(i.interjection_count, 0))::FLOAT8 AS "interjection_count!",
            AVG(COALESCE(c.call_to_order_count, 0))::FLOAT8 AS "call_to_order_count!"
        FROM full_term ft
        LEFT JOIN speeches s ON s.gp = ft.gp AND s.delegate_id = ft.delegate_id
        LEFT JOIN absences_per_gp a ON a.gp = ft.gp AND a.delegate_id = ft.delegate_id
        LEFT JOIN interjections_per_gp i ON i.gp = ft.gp AND i.delegate_id = ft.delegate_id
        LEFT JOIN calls_per_gp c ON c.gp = ft.gp AND c.delegate_id = ft.delegate_id
        GROUP BY ft.gp
        "#
    )
    .fetch_all(pg)
    .await
}
