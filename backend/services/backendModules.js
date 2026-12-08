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

const query_postEndSeason = async (id) => {
  let connection;
  try {
    connection = await createConnection();
    await connection.execute(`set time_zone = "+07:00"`);
    await connection.execute(
      `update seasons set ended_at = current_timestamp() where id = ?`,
      [id],
    );
  } catch (err) {
    throw err;
  } finally {
    await connection.end();
  }
};

const query_postStartSeason = async () => {
  let connection;
  try {
    connection = await createConnection();
    await connection.execute(`SET time_zone = '+07:00'`);
    const [row] = await connection.execute(` insert into seasons values()`);
    return row;
  } catch (err) {
    throw err;
  } finally {
    await connection.end();
  }
};

module.exports = {
  query_postEnvironmentData,
  query_postWeatherData,
  query_postSensorData,
  query_postEndSeason,
  query_postStartSeason,
};
