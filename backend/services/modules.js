const createConnection = require("../config/createConnectionMysql");

const query_getSensorData = async () => {
  let connection;
  try {
    connection = await createConnection();
    const [row] = await connection.execute(`
select 
sb.batch_id,
sd.sensor_id,
s.sensor_name,
sd.recorded_at ,
sd.value,
s.unit,
cpc.condition_status,
cpc.min_value,
cpc.max_value,
cpc.target_min,
cpc.target_max ,
sd.connection,
cpc.updated_at,
spch.reason,
pb.predict_batch_id
from (
	select * from sensor_batches 
	order by batch_id DESC 
	limit 1
) as sb
left join sensor_data as sd
on sb.batch_id = sd.batch_id
left join sensors as s
on sd.sensor_id = s.sensor_id 
left join current_prediction_condition as cpc
on cpc.sensor_id = s.sensor_id 
left join prediction_batches as pb
on cpc.predict_batch_id = pb.predict_batch_id 
left join sensor_prediction_condition_history as spch 
on spch.predict_batch_id = pb.predict_batch_id 
and spch.sensor_id = sd.sensor_id `);
    return row;
  } catch (err) {
    throw err;
  } finally {
    if (connection) await connection.end();
  }
};

const query_getEnvironmentData = async () => {
  let connection;
  try {
    connection = await createConnection();
    const [row] = await connection.execute(`select * from environmentData`);
    return row;
  } catch (err) {
    throw err;
  } finally {
    connection.end();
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
    const [row] = await connection.execute(`SELECT
ss.id as season,
w.week_time as week,
wR.status as status,
wR.notes,
wR.statusClass,
wR.height,
wR.leaves
from seasons ss
join weeks w
on ss.id = w.season 
join weeklyReports wR
on w.id = wR.id`);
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
    const [row] = await connection.execute(`select * 
from seasons
order by ended_at 
limit 1`);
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
