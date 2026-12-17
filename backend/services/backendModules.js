const createConnection = require("../config/createConnectionMysql");

const query_postEnvironmentData = async () => {
  let connection;
  try {
    let list = ["Độ ẩm không khí", "Nhiệt độ"];
    let data = [40, 40];
    connection = await createConnection();
    await connection.beginTransaction();
    let [week] = await connection.execute(`select id 
        from weeks
        order by id desc 
        limit 1`);
    let [result] = await connection.execute(
      `insert into environmentData_batch(week_id)
            values(?) 
`,
      [week[0].id],
    );
    for (let sensor = 0; sensor < list.length; sensor++) {
      await connection.execute(
        `insert into environmentData_History(batch_id,parameter,value)
                values(?,?,?)`,
        [result.insertId, list[sensor], data[sensor]],
      );

      await connection.execute(
        `update environmentData
                set value = ?
                where parameter = ?`,
        [data[sensor], list[sensor]],
      );
    }
    await connection.commit();
  } catch (err) {
    if (connection) await connection.rollback();
    throw err;
  } finally {
    if (connection) await connection.end();
  }
};

const query_postWeatherData = async () => {
  let connection;
  try {
    connection = await createConnection();
    await connection.beginTransaction();
    let status_message = "Mưa";
    const [row] = await connection.execute(`select id  
from weeks w 
order by id DESC 
limit 1`);
    const [insert] = await connection.execute(
      `insert into weather_history(week_id,status_message)
            values(?,?)`,
      [row[0].id, status_message],
    );
    await connection.execute(
      `update weather
            set status_message = ?,
             id = ?`,
      [status_message, insert.insertId],
    );
    await connection.commit();
  } catch (err) {
    if (connection) await connection.rollback();
  } finally {
    if (connection) await connection.end();
  }
};

const query_postSensorData = async () => {
  let connection;
  try {
    let data = {
      "Nhiệt độ": 40,
      "Độ ẩm không khí": 80,
      "Độ ẩm đất": 50,
      "Cường độ ánh sáng": 800,
    };
    connection = await createConnection();
    await connection.beginTransaction();
    const [row] = await connection.execute(`select id  
from weeks w 
order by id DESC 
limit 1`);
    const [insert] = await connection.execute(
      `insert into sensor_batches (week_id) values (?)`,
      [row[0].id],
    );
    const [sensors] = await connection.execute(
      `select sensor_id,sensor_name from sensors`,
    );
    for (const sensor of sensors) {
      for (const value of Object.keys(data)) {
        if (sensor.sensor_name == value && data[value] != null) {
          await connection.execute(
            `insert into sensor_data (batch_id,sensor_id,value,connection)
            values(?,?,?,?)`,
            [insert.insertId, sensor.sensor_id, data[value], 1],
          );
        }
      }
    }
    await connection.commit();
  } catch (err) {
    if (connection) await connection.rollback();
    throw err;
  } finally {
    if (connection) await connection.end();
  }
};

// =====================================================
// SEASON & WEEK MANAGEMENT
// =====================================================

const query_postStartSeason = async () => {
  let connection;

  try {
    connection = await createConnection();

    await connection.beginTransaction();

    // Không cho phép có 2 mùa vụ hoạt động cùng lúc
    const [activeSeason] = await connection.execute(`
      SELECT id
      FROM seasons
      WHERE ended_at IS NULL
      LIMIT 1
      FOR UPDATE
    `);

    if (activeSeason.length > 0) {
      throw new Error("Đang có mùa vụ hoạt động");
    }

    // Tạo mùa vụ mới
    const [season] = await connection.execute(`
      INSERT INTO seasons () VALUES ()
    `);

    const seasonId = season.insertId;

    // Tạo tuần đầu tiên
    await connection.execute(`
      INSERT INTO weeks (season, week_time)
      VALUES (?, ?)
    `, [seasonId, 1]);

    await connection.commit();

    return seasonId;

  } catch (err) {
    if (connection) await connection.rollback();
    throw err;
  } finally {
    if (connection) await connection.end();
  }
};

// =====================================================
// AUTOMATIC SEASON & WEEK PROGRESSION
// =====================================================

const query_syncSeasonWeeks = async () => {
  let connection;

  try {
    connection = await createConnection();

    await connection.beginTransaction();

    await connection.execute(`SET time_zone = '+07:00'`);

    // Lấy mùa vụ đang hoạt động
    const [seasons] = await connection.execute(`
      SELECT
        id,
        started_at,
        TIMESTAMPDIFF(
          DAY,
          started_at,
          CURRENT_TIMESTAMP()
        ) AS elapsed_days
      FROM seasons
      WHERE ended_at IS NULL
      ORDER BY id DESC
      LIMIT 1
      FOR UPDATE
    `);

    if (seasons.length === 0) {
      await connection.commit();
      return;
    }

    const season = seasons[0];

    const elapsedDays = Number(season.elapsed_days);

    // Tính tuần hiện tại
    let currentWeek = Math.floor(elapsedDays / 7) + 1;

    // Nếu đã đủ 4 tuần thì kết thúc mùa vụ
    if (elapsedDays >= 28) {

      // Đảm bảo tuần 4 đã kết thúc
      await connection.execute(`
        UPDATE weeks
        SET ended_at_week = DATE_ADD(
          ?,
          INTERVAL 28 DAY
        )
        WHERE season = ?
          AND week_time = 4
          AND ended_at_week IS NULL
      `, [season.started_at, season.id]);

      // Kết thúc mùa vụ
      await connection.execute(`
        UPDATE seasons
        SET ended_at = DATE_ADD(
          started_at,
          INTERVAL 28 DAY
        )
        WHERE id = ?
          AND ended_at IS NULL
      `, [season.id]);

      await connection.commit();
      return;
    }

    // Tuần đã hoàn thành
    if (currentWeek > 1) {

      await connection.execute(`
        UPDATE weeks
        SET ended_at_week = DATE_ADD(
          ?,
          INTERVAL (week_time * 7) DAY
        )
        WHERE season = ?
          AND week_time < ?
          AND ended_at_week IS NULL
      `, [
        season.started_at,
        season.id,
        currentWeek
      ]);
    }

    // Kiểm tra tuần hiện tại đã tồn tại chưa
    const [weeks] = await connection.execute(`
      SELECT id
      FROM weeks
      WHERE season = ?
        AND week_time = ?
      LIMIT 1
    `, [season.id, currentWeek]);

    // Nếu chưa có thì tạo tuần mới
    if (weeks.length === 0) {

      await connection.execute(`
        INSERT INTO weeks (season, week_time)
        VALUES (?, ?)
      `, [season.id, currentWeek]);

    }

    await connection.commit();

  } catch (err) {

    if (connection) await connection.rollback();

    console.error("Lỗi cập nhật mùa vụ:", err.message);

    throw err;

  } finally {

    if (connection) await connection.end();

  }
};


// =====================================================
// MANUAL END SEASON
// =====================================================

const query_postEndSeason = async (id) => {
  let connection;

  try {
    connection = await createConnection();

    await connection.execute(`SET time_zone = '+07:00'`);

    await connection.execute(`
      UPDATE seasons
      SET ended_at = CURRENT_TIMESTAMP()
      WHERE id = ?
        AND ended_at IS NULL
    `, [id]);

  } catch (err) {
    throw err;
  } finally {
    if (connection) await connection.end();
  }
};

// =====================================================
// WEEKLY REPORT (từ web)
// =====================================================
const query_postWeeklyReport = async ({ height, leaves, condition, notes }) => {
  let connection;

  try {
    connection = await createConnection();
    await connection.beginTransaction();

    // Lấy tuần mới nhất của season active
    const [weeks] = await connection.execute(`
      SELECT w.id
      FROM weeks w
      JOIN seasons s ON s.id = w.season
      WHERE s.ended_at IS NULL
      ORDER BY w.week_time DESC, w.id DESC
      LIMIT 1
      FOR UPDATE
    `);

    if (weeks.length === 0) {
      throw new Error("Chưa có mùa vụ hoạt động");
    }

    const weekId = weeks[0].id;

    // Map condition → status + statusClass
    const conditionMap = {
      Good: { status: "Tốt", statusClass: "good" },
      Normal: { status: "Bình thường", statusClass: "normal" },
      Poor: { status: "Chậm", statusClass: "bad" },
    };

    const mapped = conditionMap[condition] || conditionMap.Normal;

    // Kiểm tra đã có báo cáo cho tuần này chưa
    const [existing] = await connection.execute(
      `SELECT id FROM weeklyReports WHERE id = ? LIMIT 1`,
      [weekId]
    );

    if (existing.length > 0) {
      // Update
      await connection.execute(
        `UPDATE weeklyReports
         SET status = ?, notes = ?, statusClass = ?, height = ?, leaves = ?
         WHERE id = ?`,
        [
          mapped.status,
          notes,
          mapped.statusClass,
          Math.round(height),
          Math.round(leaves),
          weekId,
        ]
      );
    } else {
      // Insert (các cột growth mặc định 0 — sẽ tính sau nếu cần)
      await connection.execute(
        `INSERT INTO weeklyReports
           (id, status, notes, statusClass, height, leaves, leaves_growth, height_growth)
         VALUES (?, ?, ?, ?, ?, ?, 0, 0)`,
        [
          weekId,
          mapped.status,
          notes,
          mapped.statusClass,
          Math.round(height),
          Math.round(leaves),
        ]
      );
    }

    await connection.commit();
  } catch (err) {
    if (connection) await connection.rollback();
    throw err;
  } finally {
    if (connection) await connection.end();
  }
};

module.exports = {
  query_postEnvironmentData,
  query_postWeatherData,
  query_postSensorData,
  query_postEndSeason,
  query_postStartSeason,
  query_syncSeasonWeeks,
  query_postWeeklyReport,
};