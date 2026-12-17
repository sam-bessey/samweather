import * as SunCalc from "suncalc";
import { getIcon } from "./themes";
import { formatDate, formatSuncalc, getFeelsLike, getWeatherCode } from "./formatting";

// Fetch weather data and return it (And some other stuff)

async function formatData(source, data) {
    if (source === "NWS") {
        const infoData = data[0];
        const mainData = data[1];
        const hourlyData = data[2];
        /////////////////
        // HOURLY DATA //
        /////////////////

        // Create array of hours
        let formattedHours = [];

        const astroData = await calcAstro(
            infoData.geometry.coordinates[1],
            infoData.geometry.coordinates[0],
            new Date(),
        );

        // Put hours in the array sorted by day
        for (let i = 0; i < hourlyData.properties.periods.length; i++) {
            const thisHour = hourlyData.properties.periods[i];

            const { isDaytime } = await calcAstro(
                infoData.geometry.coordinates[1],
                infoData.geometry.coordinates[0],
                new Date(thisHour.startTime),
            );

            // Format the hour
            const formattedThisHour = {
                time: formatDate(thisHour.startTime, true),
                // isDaytime: thisHour.isDaytime,
                isDaytime: isDaytime,
                temperature: thisHour.temperature,
                precipitation: thisHour.probabilityOfPrecipitation.value,
                dewPoint: thisHour.dewpoint.value,
                humidity: thisHour.relativeHumidity.value,
                wind: {
                    speed: thisHour.windSpeed,
                    direction: thisHour.windDirection,
                },
                icon: getIcon(thisHour.shortForecast, isDaytime, false),
                shortForecast: thisHour.shortForecast,
                feelsLike: getFeelsLike(
                    thisHour.temperature,
                    thisHour.relativeHumidity.value,
                    thisHour.windSpeed,
                    true,
                ),
            };

            // If its the first hour, add it to a new day:
            if (formattedHours.length === 0) {
                formattedHours.push({
                    date: formatDate(thisHour.startTime, false),
                    hours: [formattedThisHour],
                });
            } else {
                // See if theres already been a day created that this hour is in
                let foundDay = false;
                for (let x = 0; x < formattedHours.length; x++) {
                    if (
                        formattedHours[x].date ==
                        formatDate(thisHour.startTime, false)
                    ) {
                        // This means they are the same day
                        formattedHours[x].hours.push(formattedThisHour);
                        foundDay = true;
                        break;
                    }
                }
                if (!foundDay) {
                    // This means its the first hour of a new day
                    formattedHours.push({
                        date: formatDate(thisHour.startTime, false),
                        hours: [formattedThisHour],
                    });
                }
            }
        }

        ///////////////
        // MAIN DATA //
        ///////////////

        // Create array of days
        let formattedDays = [];

        for (let i = 0; i < mainData.properties.periods.length; i++) {
            const thisPeriod = mainData.properties.periods[i];
            const dayDate = formatDate(thisPeriod.startTime, false);

            const matchingHourGroup = formattedHours.find(
                (day) => day.date === dayDate,
            );

            let high = -Infinity;
            let low = Infinity;

            if (matchingHourGroup) {
                for (const hour of matchingHourGroup.hours) {
                    const thisTemp = hour.temperature;
                    if (thisTemp > high) high = thisTemp;
                    if (thisTemp < low) low = thisTemp;
                }
            }

            if (thisPeriod.isDaytime || i === 0) {
                formattedDays.push({
                    name: thisPeriod.name,
                    date: dayDate,
                    precipitation: thisPeriod.probabilityOfPrecipitation.value,
                    wind: {
                        speed: thisPeriod.windSpeed,
                        direction: thisPeriod.windDirection,
                    },
                    shortForecast: thisPeriod.shortForecast,
                    // change detailedForecast based on settings
                    detailedForecast:
                        localStorage.getItem("personality") === "Concise"
                            ? thisPeriod.shortForecast
                            : thisPeriod.detailedForecast,
                    icon: getIcon(
                        thisPeriod.shortForecast,
                        thisPeriod.isDaytime,
                    ),
                    highTemp: high,
                    lowTemp: low,
                });
            }
        }

        ////////////////
        // FINAL DATA //
        ////////////////

        // Create final formatted JSON data
        const formattedData = {
            info: {
                office: infoData.properties.cwa,
                forecastURL: infoData.properties.forecast,
                forecastHourlyURL: infoData.properties.forecastHourly,
                city: infoData.properties.relativeLocation.properties.city,
                state: infoData.properties.relativeLocation.properties.state,

                location: {
                    // NWS has latitude and longitude in other order for some reason
                    lat: infoData.geometry.coordinates[1],
                    long: infoData.geometry.coordinates[0],
                },
            },
            days: formattedDays,
            hours: formattedHours,
            astronomical: astroData,
        };

        console.log("FORMATTED DATA FiNAL", formattedData);
        return formattedData;
    } else if (source === "Open-Meteo") {
        // get all the days
        const days = data.daily.time;
        
        // Get daily forecast
        const formattedDays = days.map((day, index)=>{
            return {
                date: day.time,
                highTemp: data.daily.temperature_2m_max[index],
                lowTemp: data.daily.temperature_2m_min[index],
                icon: getIcon(getWeatherCode(data.daily.weather_code[index])),
                shortForecast: getWeatherCode(data.daily.weather_code[index]),
                precipitation: data.daily.precipitation_sum[index],
                wind: {
                    speed: data.daily.wind_speed_10m_max[index],
                    direction: data.daily.wind_direction_10m_dominant[index],
                },
                name: day.time, //TODO: Get good name
            }
        })
        
    } else {
        console.log("UNKNOWN WEATHER SOURCE ", source)
    }
}

export async function fetchAlerts(coordinates) {
    // Coordinates: [lat, long]
    try {
        // Fetch the data
        return fetch(
            "https://api.weather.gov/alerts/active?point=" +
                Number(coordinates[0]).toFixed(4) +
                "," +
                Number(coordinates[1]).toFixed(4),
        ).then(async (response) => {
            const data = await response.json();

            console.log(data);
            // Format the data
            let formattedAlerts = [];
            for (let i = 0; i < data.features.length; i++) {
                const thisAlert = data.features[i].properties;
                formattedAlerts.push({
                    title: thisAlert.event,
                    description: thisAlert.description.replaceAll("* ", ""),
                    instructions: thisAlert.instruction,
                    severity: thisAlert.severity,
                    urgency: thisAlert.urgency,
                    headline: thisAlert.headline,
                });
            }

            // Return the data
            console.log("FORMATTED ALERTS", formattedAlerts);
            return formattedAlerts;
        });
    } catch (error) {
        console.error("Error getting alerts", error);
    }
}

export async function calcAstro(lat, long, time = new Date()) {
    // calculate astronomical data via suncalc.
    // lat: latitude of location (obvious)
    // long: longitude
    // time: date and time to calculate for

    ///////////////////////////////
    // ASTRONOMICAL (sun / moon) //
    ///////////////////////////////
    const times = SunCalc.getTimes(time, lat, long);
    const position = SunCalc.getPosition(time, lat, long);

    console.log(`Sunrise time: ${times.sunrise.toLocaleString()}`);

    //Moon
    const moonTimes = SunCalc.getMoonTimes(time, lat, long);
    console.log("MOONRISE", moonTimes);
    const moonIllumination = SunCalc.getMoonIllumination(time);
    const phaseNames = [
        "New Moon",
        "Waxing Crescent",
        "First Quarter",
        "Waxing Gibbous",
        "Full Moon",
        "Waning Gibbous",
        "Last Quarter",
        "Waning Crescent",
    ];
    const { phase } = SunCalc.getMoonIllumination(time);
    const phaseName = phaseNames[Math.round(phase * 8) % 8];
    const moonPosition = SunCalc.getMoonPosition(time, lat, long);

    const formattedAstronomical = {
        sun: {
            sunrise: formatSuncalc(times.sunrise),
            sunset: formatSuncalc(times.sunset),
            sunsetDate: times.sunset,
            sunriseDate: times.sunrise,
            noon: formatSuncalc(times.solarNoon),
            goldenHour: formatSuncalc(times.goldenHour),
            morningGoldenHour: formatSuncalc(times.goldenHourEnd),
            altitude: Math.round(position.altitude),
            dawn: formatSuncalc(times.dawn),
            dusk: formatSuncalc(times.dusk),
        },
        moon: {
            moonrise: formatSuncalc(moonTimes.rise),
            moonset: formatSuncalc(moonTimes.set),
            phase: phaseName,
            distance: Math.round(moonPosition.distance),
            altitude: Math.round(moonPosition.altitude),
            illumination: Math.round(moonIllumination.fraction * 100) + "%",
        },
        isDaytime: time < times.sunset && time > times.sunrise,
    };
    console.log("Is it daytime ", time < times.sunset && time > times.sunrise);
    console.log("sunset ", times.sunset, "sunrise", times.sunrise);

    return formattedAstronomical;
}

export async function fetchWeather(coordinates) {
    // This will take coordinates and fetch the weather from the correct source.
    // Coordinates: [lat, long]
    try {
        // First try NWS api, and throw an error and then do open-meteo if NWS doesn't work

        // Format the coordinates correctly. Api only supports up to 4 decimal points
        const formattedCoordinates = [
            Number(coordinates[0]).toFixed(4),
            Number(coordinates[1]).toFixed(4),
        ];

        // create url to get the location info
        const infoUrl =
            "https://api.weather.gov/points/" +
            formattedCoordinates[0] +
            "," +
            formattedCoordinates[1];

        // fetch info data
        const infoResponse = await fetch(infoUrl);

        // Throw error if it doesn't work so it can go onto open-meteo
        if (!infoResponse.ok) throw new Error("NWS api error");

        // get the json data
        const infoData = await infoResponse.json();
        console.log("Info data:", infoData);

        // Get the main data
        const mainResponse = await fetch(infoData.properties.forecast);

        // Throw error if it doesn't work so it can go onto open-meteo
        if (!mainResponse.ok) throw new Error("NWS api error");

        // get the json data
        const mainData = await mainResponse.json();
        console.log("Main data:", mainData);

        // Get the hourly data
        const hourlyResponse = await fetch(infoData.properties.forecastHourly);
        if (!hourlyResponse.ok) throw new Error("NWS api error");

        // get the json data
        const hourlyData = await hourlyResponse.json();
        console.log("Hourly data:", hourlyData);

        // Return all the data
        return formatData("NWS", [infoData, mainData, hourlyData]);
    } catch (error) {
        // This will run if the NWS doesn't work.

        console.log("NWS not available. Using open-meteo instead");

        // create the url
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${coordinates[0]}&longitude=${coordinates[1]}&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,temperature_80m,wind_speed_10m,wind_direction_10m,wind_gusts_10m&current=temperature_2m,weather_code&forecast_days=14&daily=wind_speed_10m_max,wind_direction_10m_dominant,precipitation_sum,temperature_2m_max,temperature_2m_min,weather_code`;
console.log("url", url)
        const response = await fetch(url);
        const data = await response.json();
        console.log("Open-Meteo data:", data)

        return formatData("Open-Meteo", data);
    }
}

export async function fetchLocation(address) {
    try {
        const trimmedAddress = address.trim();

        if (trimmedAddress === "") {
            return [];
        }

        const url =
            "https://nominatim.openstreetmap.org/search?q=" +
            encodeURIComponent(trimmedAddress) +
            "&format=jsonv2";

        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Location lookup failed: ${response.status}`);
        }

        const data = await response.json();
        console.log("Location search data for", trimmedAddress, data);
        return data;
    } catch (error) {
        console.error(
            "Error getting location data for",
            address,
            "Error was:",
            error,
        );
        return [];
    }
}
