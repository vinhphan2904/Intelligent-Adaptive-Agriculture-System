const createConnection = require("../config/createConnectionMysql");


const query_getSensorData = async () => {
    let connection;

    try {
        connection = await createConnection();

        await connection.beginTransaction();

        // =========================================
        // 1. LẤY MÙA VỤ ĐANG HOẠT ĐỘNG MỚI NHẤT
        // =========================================

        const [seasons] = await connection.execute(`
            SELECT id
            FROM seasons
            WHERE ended_at IS NULL
            ORDER BY id DESC
            LIMIT 1
            FOR UPDATE
        `);

        if (seasons.length > 0) {

            const seasonId = seasons[0].id;

            // =========================================
            // 2. LẤY TUẦN MỚI NHẤT CỦA MÙA VỤ
            // =========================================

            const [weeks] = await connection.execute(`
                SELECT id, week_time
                FROM weeks
                WHERE season = ?
                ORDER BY week_time DESC, id DESC
                LIMIT 1
                FOR UPDATE
            `, [seasonId]);

            if (weeks.length > 0) {

                const weekId = weeks[0].id;
                const weekTime = weeks[0].week_time;

                // =========================================
                // 3. TÌM PREDICTION BATCH CỦA TUẦN
                // =========================================

                const [batches] = await connection.execute(`
                    SELECT predict_batch_id
                    FROM prediction_batches
                    WHERE week_id = ?
                    ORDER BY predict_batch_id DESC
                    LIMIT 1
                    FOR UPDATE
                `, [weekId]);

                let predictBatchId;

                if (batches.length > 0) {

                    // Đã có batch thì sử dụng lại
                    predictBatchId = batches[0].predict_batch_id;

                } else {

                    // Chưa có batch thì tạo mới
                    const [batch] = await connection.execute(`
                        INSERT INTO prediction_batches (week_id)
                        VALUES (?)
                    `, [weekId]);

                    predictBatchId = batch.insertId;
                }

                // =========================================
                // 4. CẬP NHẬT CURRENT CONDITION
                // TỪ FIXED_WEEK
                // =========================================

                const [fixedRows] = await connection.execute(`
                    SELECT
                        sensor_id,
                        min,
                        max,
                        min_target,
                        max_target
                    FROM fixed_week
                    WHERE week_id = ?
                `, [weekTime]);

                if (fixedRows.length === 0) {
                    throw new Error(
                        `Không tìm thấy fixed_week cho tuần ${weekTime}`
                    );
                }

                await connection.execute(`
                    INSERT INTO current_prediction_condition (
                        sensor_id,
                        min_value,
                        max_value,
                        target_min,
                        target_max,
                        week_id
                    )
                    SELECT
                        sensor_id,
                        min,
                        max,
                        min_target,
                        max_target,
                        ?
                    FROM fixed_week
                    WHERE week_id = ?

                    ON DUPLICATE KEY UPDATE
                        min_value = VALUES(min_value),
                        max_value = VALUES(max_value),
                        target_min = VALUES(target_min),
                        target_max = VALUES(target_max),
                        week_id = VALUES(week_id)
                `, [predictBatchId, weekTime]);
            }
        }

        // =========================================
        // 5. LẤY DỮ LIỆU SENSOR SAU KHI CẬP NHẬT
        // =========================================

        const [rows] = await connection.execute(`
            SELECT
                sb.batch_id,
                sd.sensor_id,
                s.sensor_name,
                sd.recorded_at,
                sd.value,
                s.unit,

                cpc.min_value,
                cpc.max_value,
                cpc.target_min,
                cpc.target_max,

                sd.connection,
                cpc.updated_at,

                spch.reason,
                pb.predict_batch_id

            FROM (
                SELECT *
                FROM sensor_batches
                ORDER BY batch_id DESC
                LIMIT 1
            ) AS sb

            LEFT JOIN sensor_data AS sd
                ON sb.batch_id = sd.batch_id

            LEFT JOIN sensors AS s
                ON sd.sensor_id = s.sensor_id

            LEFT JOIN current_prediction_condition AS cpc
                ON cpc.sensor_id = s.sensor_id

            LEFT JOIN prediction_batches AS pb
                ON cpc.week_id = pb.predict_batch_id

            LEFT JOIN sensor_prediction_condition_history AS spch
                ON spch.predict_batch_id = pb.predict_batch_id
                AND spch.sensor_id = sd.sensor_id
        `);

        await connection.commit();

        return rows;

    } catch (err) {

        if (connection) {
            await connection.rollback();
        }

        console.error("query_getSensorData:", err.message);

        throw err;

    } finally {

        if (connection) {
            await connection.end();
        }
    }
};

const query_getEnvironmentData = async () => {
  let connection;
  try {
    connection = await createConnection();

    // Check xem season active đã có batch environment nào chưa
    const [batches] = await connection.execute(`
      SELECT COUNT(*) as cnt
      FROM environmentData_batch eb
      JOIN weeks w ON w.id = eb.week_id
      JOIN seasons s ON s.id = w.season
      WHERE s.ended_at IS NULL
    `);

    if (batches[0].cnt === 0) {
      // Chưa có data → trả về bảng với value = NULL
      const [row] = await connection.execute(
        `SELECT parameter, NULL as value, unit FROM environmentData`
      );
      return row;
    }

    const [row] = await connection.execute(`select * from environmentData`);
    return row;
  } catch (err) {
    throw err;
  } finally {
    await connection.end();
  }
};

const query_getWeatherData = async () => {
  let connection;
  try {
    connection = await createConnection();
    const [row] = await connection.execute(
      "select status_message from weather ",
    );
    return row;
  } catch (err) {
    throw err;
  } finally {
    await connection.end();
  }
};

const query_getDeviceStatus = async () => {
  let connection;
  try {
    connection = await createConnection();
    const [row] = await connection.execute("select * from devices");
    return row;
  } catch (err) {
    throw err;
  } finally {
    await connection.end();
  }
};

const query_getAi_Analysis = async () => {
  let connection;
  try {
    connection = await createConnection();
    const [row] = await connection.execute(`select message,accuracy,status 
from ai_analysis 
order by recored_at DESC 
limit 1`);
    return row;
  } catch (err) {
    throw err;
  } finally {
    await connection.end();
  }
};

const query_getHistoryDataSensor = async () => {
  let connection;
  try {
    connection = await createConnection();
    const [row] =
      await connection.execute(`select cdd.sensor_id,s.sensor_name,cdd.average_value,cdd.unit
from(
	select day_id
	from history_dataSensor hds 
	order by day_id DESC
	limit 1
) as d
left join current_daily_dataSensor cdd
on d.day_id = cdd.day
left join sensors s
on s.sensor_id  = cdd.sensor_id 
order by cast(substring(cdd.sensor_id,5) as Unsigned) ASc
`);
    return row;
  } catch (err) {
    throw err;
  } finally {
    await connection.end();
  }
};

const query_getHistoryCropComparision = async () => {
  let connection;
  try {
    connection = await createConnection();
    const [row] = await connection.execute(`select ss.id AS season_id,
    w.week_time AS week_id,
    hcc.sensor_id AS sensor_id,
    hcc.current_target_value AS target_value,
    hcc.unit AS unit,
    w.ended_at_week AS date
from seasons as ss
 join weeks as w
on ss.id = w.season
 join prediction_batches as pb
on w.week_time = pb.week_id
 join history_crop_comparision as hcc
on hcc.predict_batch_id = pb.predict_batch_id
 join sensors as s
on s.sensor_id = hcc.sensor_id
ORDER BY
    ss.id ASC,
    w.id ASC,
    hcc.sensor_id ASC`);
    return row;
  } catch (err) {
    throw err;
  } finally {
    await connection.end();
  }
};

const query_getWeeklyReports = async () => {
  let connection;
  try {
    connection = await createConnection();
    const [row] = await connection.execute(`
      SELECT
        ss.id as season,
        w.week_time as week,
        wR.status as status,
        wR.notes,
        wR.statusClass,
        wR.height,
        wR.leaves,
        ai.message as ai_message,
        ai.accuracy as ai_accuracy,
        ai.status as ai_status
      FROM seasons ss
      JOIN weeks w ON ss.id = w.season
      JOIN weeklyReports wR ON w.id = wR.id
      LEFT JOIN ai_analysis ai ON ai.week_id = w.id
    `);
    return row;
  } catch (err) {
    throw err;
  } finally {
    await connection.end();
  }
};

const query_getserverActive = async () => {
  let connection;
  try {
    connection = await createConnection();
    const [row] = await connection.execute(`SELECT
    id,
    DATE_FORMAT(
        started_at,
        '%Y-%m-%d %H:%i:%s'
    ) AS started_at,
    ended_at
FROM seasons
WHERE ended_at IS NULL
ORDER BY id DESC
LIMIT 1;`);
    return row;
  } catch (err) {
    console.log(err.message);
    throw err;
  } finally {
    await connection.end();
  }
};
module.exports = {
  query_getSensorData,
  query_getEnvironmentData,
  query_getWeatherData,
  query_getDeviceStatus,
  query_getAi_Analysis,
  query_getHistoryDataSensor,
  query_getHistoryCropComparision,
  query_getWeeklyReports,
  query_getserverActive,
};
