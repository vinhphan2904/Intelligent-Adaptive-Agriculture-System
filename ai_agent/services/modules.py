from pydantic import BaseModel

class PredictionInput(BaseModel):
    growth_week : int
    temperature_avg : int
    air_humidity_avg : int
    soil_moisture_avg : int
    light_lux_avg : int
    plant_height : int
    leaf_count : int
    height_growth :int
    leaves_growth :int


class PredictionOutput(BaseModel):
    next_temp_min :int
    next_temp_max : int
    next_air_humidity_min: int 
    next_air_humidity_max: int 
    next_soil_moisture_min: int 
    next_soil_moisture_max: int 
    next_light_lux_min: int 
    next_light_lux_max: int 
    next_week_light_lux_hours : int

def predict(data : PredictionInput):
    week = data.growth_week
    return {
        "week" : week
    }