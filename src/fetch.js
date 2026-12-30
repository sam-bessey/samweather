import * as SunCalc from "suncalc";
import { getIcon } from "./themes";
import {
    formatDate,
    formatSuncalc,
    getFeelsLike,
    getWindDirection,
    getWeatherCode,
} from "./formatting";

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
        const formattedDays = days.map((day, index) => {
            return {
                date: data.daily.time[index],
                highTemp: data.daily.temperature_2m_max[index],
                lowTemp: data.daily.temperature_2m_min[index],
                icon: getIcon(getWeatherCode(data.daily.weather_code[index])),
                shortForecast: getWeatherCode(data.daily.weather_code[index]),
                detailedForecast: getWeatherCode(
                    data.daily.weather_code[index],
                ),
                precipitation: data.daily.precipitation_sum[index],
                wind: {
                    speed: data.daily.wind_speed_10m_max[index],
                    direction: data.daily.wind_direction_10m_dominant[index],
                },
                name: data.daily.time[index], //TODO: Get good name
            };
        });

        // Format hourly forecast
        let formattedHourly = [];

        // Find the time to start on instead of showing past hours
        const startingHourIndex = Number(
            data.current.time.split("T")[1].split(":")[0],
        );

        // loop through each hour
        for (let i = startingHourIndex; i < data.hourly.time.length; i++) {
            // Check if this day has not been added yet
            if (
                !formattedHourly?.at(-1) ||
                formattedHourly?.at(-1).date !==
                    data.hourly.time[i].split("T")[0]
            ) {
                // This will run if it is the first hour of a day

                formattedHourly.push({
                    date: data.hourly.time[i].split("T")[0],
                    hours: [],
                });
            }

            // Find out if it is daytime
            const { isDaytime } = await calcAstro(
                data.latitude,
                data.longitude,
                new Date(data.hourly.time[i]),
            );

            // Add this hour to the day
            formattedHourly?.at(-1).hours.push({
                time: data.hourly.time[i].split("T")[1],
                isDaytime: isDaytime,
                temperature: data.hourly.temperature_2m[i],
                humidity: data.hourly.relative_humidity_2m[i],
                feelsLike: getFeelsLike(
                    data.hourly.temperature_2m[i],
                    data.hourly.relative_humidity_2m[i],
                    data.hourly.wind_speed_10m[i],
                ),
                wind: {
                    speed: data.hourly.wind_speed_10m[i],
                    direction: getWindDirection(
                        data.hourly.wind_direction_10m[i],
                    ),
                    gusts: data.hourly.wind_gusts_10m[i],
                },
                precipitation: data.hourly.precipitation_probability[i],
                icon: getIcon(getWeatherCode(data.hourly.weather_code[i])),
                shortForecast: getWeatherCode(data.hourly.weather_code[i]),
            });
        }

        // Astronomical data
        const astroData = await calcAstro(
            data.latitude,
            data.longitude,
            new Date(),
        );

        // Put it all together
        const formattedData = {
            days: formattedDays,
            hours: formattedHourly,
            astronomical: astroData,
            info: {
                location: {
                    lat: data.latitude,
                    long: data.longitude,
                },
            },
        };

        console.log("Formatted data", formattedData);

        return formattedData;
    } else {
        console.log("UNKNOWN WEATHER SOURCE ", source);
    }
}

export async function fetchAlerts(coordinates) {
    // Coordinates: [lat, long]
    try {
        // Fetch the data
        const alerts = await fetch(
            "https://api.weather.gov/alerts/active?point=" +
                Number(coordinates[0]).toFixed(4) +
                "," +
                Number(coordinates[1]).toFixed(4),
        );

        if (!alerts.ok) {
            console.log(
                "Something went wrong gettng alerts. This may be because open-meteo API was used.",
            );
            return;
        }

        const data = await alerts.json();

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
    } catch (error) {
        console.log("Error getting alerts", error);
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

    //Moon
    const moonTimes = SunCalc.getMoonTimes(time, lat, long);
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
        const mainResponse = await fetch(
            `${infoData.properties.forecast}${localStorage.getItem("units") === "Metric" ? "?units=si" : ""}`,
        );

        // Throw error if it doesn't work so it can go onto open-meteo
        if (!mainResponse.ok) throw new Error("NWS api error");

        // get the json data
        const mainData = await mainResponse.json();
        console.log("Main data:", mainData);

        // Get the hourly data
        const hourlyResponse = await fetch(
            `${infoData.properties.forecastHourly}${localStorage.getItem("units") === "Metric" ? "?units=si" : ""}`,
        );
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
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${coordinates[0]}&longitude=${coordinates[1]}&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code,temperature_80m,wind_speed_10m,wind_direction_10m,wind_gusts_10m&current=temperature_2m,weather_code&forecast_days=14&daily=wind_speed_10m_max,wind_direction_10m_dominant,precipitation_sum,temperature_2m_max,temperature_2m_min,weather_code&timezone=auto${localStorage.getItem("units") === "US" ? "&wind_speed_unit=mph&temperature_unit=fahrenheit&precipitation_unit=inch" : ""}`;
        console.log("url", url);
        const response = await fetch(url);
        const data = await response.json();
        console.log("Open-Meteo data:", data);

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
