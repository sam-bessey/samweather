import {
    Cloud,
    CloudFog,
    CloudLightning,
    CloudMoon,
    CloudMoonRain,
    CloudRain,
    CloudSun,
    CloudSunRain,
    Moon,
    Snowflake,
    Sun,
} from "lucide-react";

export function getIcon(shortForecast, isDaytime) {
    // Gets the icon for the current weather conditions
    // description: the shortForecast for the hour you would like to use
    // isDaytime: true or false, whether its daytime
    let icon;
    const description = shortForecast.toLowerCase();

    if (
        description.includes("mostly sunny") ||
        description.includes("partly cloudy") ||
        description.includes("mostly clear") ||
        description.includes("mostly cloudy") ||
        description.includes("partly sunny")
    ) {
        if (isDaytime) {
            icon = CloudSun;
        } else {
            icon = CloudMoon;
        }
    } else if (
        description.includes("snow") ||
        description.includes("blizzard") ||
        description.includes("flurries") ||
        description.includes("hail") ||
        description.includes("sleet")
    ) {
        icon = Snowflake;
    } else if (
        description.includes("thunder") ||
        description.includes("t-storm")
    ) {
        icon = CloudLightning;
    } else if (
        description.includes("showers") ||
        description.includes("rain") ||
        description.includes("drizzle")
    ) {
        if (
            description.includes("sun") ||
            description.includes("partly cloudy") ||
            description.includes("mostly sunny")
        ) {
            if (isDaytime) {
                icon = CloudSunRain;
            } else {
                icon = CloudMoonRain;
            }
        } else {
            icon = CloudRain;
        }
    } else if (
        description.includes("cloud") ||
        description.includes("frost") ||
        description.includes("overcast")
    ) {
        icon = Cloud;
    } else if (
        description.includes("sunny") ||
        description === "sunny" ||
        description.includes("sun") ||
        description.includes("clear")
    ) {
        if (isDaytime) {
            icon = Sun;
        } else {
            icon = Moon;
        }
    } else if (
        description.includes("mist") ||
        description.includes("fog") ||
        description.includes("haze") ||
        description.includes("smoke")
    ) {
        icon = CloudFog;
    } else {
        console.log("Could not find correct icon for ", description);
    }
    return icon;
}

export function getBg(shortForecast, isDaytime, astronomical) {
    // Gets the background for the current weather conditions
    // description: the shortForecast for the hour you would like to use
    // isDaytime: true or false, whether its daytime
    // astronomical: the astronomical data for sunset and stuff. Only needed if getBgInstead is true.
    // TODO: Find better pictures for thunder, cloudy sunset

    // Check if data is loaded
    if (!astronomical?.sun?.sunset) return "";
    
    // lowercase it
    const description = shortForecast.toLowerCase();

    // Format dates and calculate sunset/sunrise
    const now = new Date();
    const sunset =
        astronomical.sun.sunsetDate ?? new Date(astronomical.sun.sunset);
    const sunrise =
        astronomical.sun.sunriseDate ?? new Date(astronomical.sun.sunrise);
    const isSunset = !isNaN(sunset) && Math.abs(sunset - now) <= 30 * 60 * 1000;
    const isSunrise =
        !isNaN(sunrise) && Math.abs(sunrise - now) <= 30 * 60 * 1000;
    console.log("Is sunset", isSunset);
    console.log("Is sunrise", isSunrise);

    // For some things, time of day doesn't matter.
    // like snow
    if (
        description.includes("snow") ||
        description.includes("blizzard") ||
        description.includes("flurries") ||
        description.includes("hail") ||
        description.includes("sleet")
    ) {
        setDarkMode(false); // snow is light
        return "/samweather/images/snow.JPEG";
    }
    // and thunder
    else if (
        description.includes("thunder") ||
        description.includes("t-storm")
    ) {
        setDarkMode(true); // thunder is dark
        return "/samweather/images/cloudyNightT.JPEG";
    }

    // Do sunset/sunrise backgrounds next
    // If there aren't any good pictures, it will go on to find a day/night background
    if (isSunset || isSunrise) {
        // Set dark mode to false
        setDarkMode(false);

        // If there are clouds
        if (
            description.includes("partly cloudy") ||
            description.includes("mostly cloudy") ||
            description.includes("partly sunny") ||
            description.includes("cloudy")
        ) {
            return "/samweather/images/partlyCloudySunset.JPEG";
        }

        // If it is clear
        else if (
            description.includes("sunny") ||
            description.includes("mostly sunny") ||
            description.includes("mostly clear") ||
            description.includes("sunny") ||
            description.includes("sun") ||
            description.includes("clear")
        ) {
            return "/samweather/images/clearSunset.JPEG";
        }
    }

    // Next do day pictures
    if (isDaytime) {
        // Set dark mode to false
        setDarkMode(false);
        // If it is mostly cloudy
        if (description.includes("mostly cloudy")) {
            return "/samweather/images/mostlyCloudyDay.JPEG";
        }

        // If it's only partly cloudy
        else if (
            description.includes("mostly sunny") ||
            description.includes("partly cloudy") ||
            description.includes("mostly clear") ||
            description.includes("partly sunny")
        ) {
            return "/samweather/images/partlyCloudyDay.JPEG";
        }

        // rainy
        else if (
            description.includes("showers") ||
            description.includes("rain") ||
            description.includes("drizzle")
        ) {
            return "/samweather/images/oceanDay.JPEG";
        }

        // cloudy
        else if (
            description.includes("cloud") ||
            description.includes("frost")
        ) {
            return "/samweather/images/cloudyDay.JPEG";
        }

        // sunny
        else if (
            description.includes("sunny") ||
            description === "sunny" ||
            description.includes("sun") ||
            description.includes("clear")
        ) {
            return "/samweather/images/clearDayT.JPEG";
        }

        // mist, smoke, fog, etc.
        else if (
            description.includes("mist") ||
            description.includes("fog") ||
            description.includes("haze") ||
            description.includes("smoke")
        ) {
            return "/samweather/images/cloudyDayT.JPEG";
        }

        // if nothing can be found?
        else {
            console.log("Could not find background for ", description);
        }
    } else {
        // Set dark mode to true because it's night
        setDarkMode(true);

        // Now do night pictures

        // If it's only a little cloudy
        if (
            description.includes("mostly sunny") ||
            description.includes("partly cloudy") ||
            description.includes("mostly clear") ||
            description.includes("mostly cloudy") ||
            description.includes("partly sunny")
        ) {
            return "/samweather/images/clearNight.JPEG";
        }

        // If it's clear
        if (
            description.includes("sunny") ||
            description === "sunny" ||
            description.includes("sun") ||
            description.includes("clear")
        ) {
            return "/samweather/images/secondClearNight.JPEG";
        }

        // And everyting else...
        else {
            return "/samweather/images/cloudyNightT.JPEG";
        }
    }
}

function setDarkMode(darkMode) {
    // setDarkMode
    // darkMode: true or false, if it should be dark mode.
    const root = window.document.documentElement;
    console.log("setting dark mode to ", darkMode);
    if (darkMode) {
        root.classList.add("dark");
    } else {
        root.classList.remove("dark");
    }
}
