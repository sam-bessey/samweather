import { motion } from "motion/react";
import { useState, useEffect, useRef } from "react";
import {
    Search,
    Building2,
    MapPin,
    House,
    Earth,
    WavesHorizontal,
    Road,
    PlaneTakeoff,
    Store,
    Building,
    GraduationCap,
    Church,
    MountainSnow,
    Utensils,
    TreePine,
    Droplet,
    Sunset,
    Sunrise,
    Sparkles,
    Wind,
    Clock,
    Target,
    CalendarDays,
    Sun,
    Thermometer,
    ThermometerSun,
    ThermometerSnowflake,
    ChevronRight,
    ChevronUp,
    TriangleAlert,
    Moon,
    RulerDimensionLine,
    Eclipse,
    ArrowUpFromLine,
    ArrowDownFromLine,
    SunMoon,
    SeparatorHorizontal,
    X,
    Ellipsis,
    Settings,
    Lightbulb,
} from "lucide-react";
import * as SunCalc from "suncalc";
import {
    fetchWeather,
    fetchAlerts,
    fetchLocation,
    calcAstro,
} from "./fetch.js";
import SettingsPage from "./Settings.jsx";
import "./styles.css";
import Bridge from "/src/icons/bridge.svg";
import Island from "/src/icons/island.svg";
import { getBg } from "./themes.js";
import { formatDate, getFeelsLike } from "./formatting.js";
import Card from "./Ui.jsx";

// Set localStorage for unset settings.
if (localStorage.getItem("units") === null) {
    localStorage.setItem("unit", "US");
}
if (localStorage.getItem("personality") === null) {
    localStorage.setItem("personality", "Default");
}

function MenuItem({ icon, name, onClick }) {
    // Item to put in menu
    // icon: icon next to the name
    // name: its the name
    // onClick: what do do when clicking this
    return (
        <div className="flex p-2" onClick={onClick}>
            <div className="scale-80 mt-0.5">{icon}</div>
            <h2 className="text-[1px] ml-2">{name}</h2>
        </div>
    );
}

function Menu({ ref, children }) {
    // This is the menu that opens when you click the three dots

    return (
        <motion.div
            initial="hidden"
            animate="visible"
            variants={{
                hidden: { opacity: 0, y: 20 },
                visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.5 },
                },
            }}
            ref={ref}
            className="fixed z-51 bg-transparent backdrop-blur-xl top-11 right-0 m-5 p-2 rounded-3xl"
        >
            {children}
        </motion.div>
    );
}

function DetailColumn({ children }) {
    // Multiple DetailRows.
    return <div className="flex flex-col w-full">{children}</div>;
}

function DetailRow({ children }) {
    // Two Details next to each other.
    return <div className="flex space-evenly w-full">{children}</div>;
}

function SearchItem({ item, onClick }) {
    return (
        <motion.li
            variants={{
                hidden: { opacity: 0, y: 20 },
                visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.5 },
                },
            }}
            key={item?.place_id}
            className="flex my-2"
            onClick={onClick}
        >
            {" "}
            <>
                {item.addresstype === "town" ||
                item.addresstype === "village" ||
                item.addresstype === "hamlet" ||
                item.addresstype === "neighbourhood" ||
                item.type === "house" ? (
                    <House />
                ) : item.addresstype === "city" ? (
                    <Building2 />
                ) : item.addresstype === "state" ||
                  item.addresstype === "country" ? (
                    <Earth />
                ) : item.addresstype === "bay" ||
                  item.addresstype === "sea" ||
                  item.addresstype === "ocean" ? (
                    <WavesHorizontal />
                ) : item.addresstype === "road" ? (
                    <Road />
                ) : item.addresstype === "aeroway" ? (
                    <PlaneTakeoff />
                ) : item.addresstype === "bridge" ? (
                    <img src={Bridge} />
                ) : item.addresstype === "shop" ? (
                    <Store />
                ) : item.addresstype === "building" ? (
                    <Building />
                ) : item.type === "school" ? (
                    <GraduationCap />
                ) : item.type === "place_of_worship" ? (
                    <Church />
                ) : item.addresstype === "beach" ? (
                    <img src={Island} />
                ) : item.addresstype === "peak" ? (
                    <MountainSnow />
                ) : item.type === "restaurant" || item.type === "pub" ? (
                    <Utensils />
                ) : item.addresstype === "nature_reserve" ? (
                    <TreePine />
                ) : (
                    <MapPin />
                )}
            </>
            <p className="ml-2 w-full cutoff">{item.display_name}</p>
        </motion.li>
    );
}

function SearchBar({
    setData,
    setAlerts,
    setLoading,
    searching,
    setSearching,
}) {
    const [text, setText] = useState("");
    const [locations, setLocations] = useState([]);
    const inputRef = useRef(null);
    const [recents, setRecents] = useState([]);

    useEffect(() => {
        if (text.trim() === "") {
            if (searching) {
                setLocations(recents);
            } else {
                setLocations([]);
            }
            return;
        }

        const timer = setTimeout(() => {
            fetchLocation(text).then((data) => {
                console.log("Search results:", data);
                setLocations(data);
            });
        }, 500);

        return () => clearTimeout(timer);
    }, [text, searching]);

    return (
        <div
            className="w-full relative"
            onBlur={() => {
                setText("");
                setSearching(false);
            }}
        >
            <div className="border rounded-lg w-full flex">
                <Search className="m-1.5" />
                <input
                    type="text"
                    placeholder="Search"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="w-full focus:outline-none"
                    onFocus={() => setSearching(true)}
                    ref={inputRef}
                />
            </div>
            <div className="w-full absolute">
                <motion.ul
                    initial="hidden"
                    key={locations.length}
                    animate="visible"
                    onMouseDown={(e) => e.preventDefault()}
                    variants={{
                        hidden: { opacity: 0, height: 0 },
                        visible: {
                            opacity: 1,
                            height: "auto",
                            transition: {
                                duration: 0.1 * locations.length,
                                staggerChildren: 0.1, // Staggers the entry of each child by 0.1s
                            },
                        },
                    }}
                    className="w-full mt-1 bg-transparent overflow-hidden"
                >
                    {locations?.map((item) => (
                        <SearchItem
                            item={item}
                            onClick={() => {
                                // Log to console
                                console.log(
                                    "fetching weather for",
                                    item.name,
                                    item.lat,
                                    item.lon,
                                );

                                // Actually fetch and display new data
                                setLoading(true);
                                fetchWeather([item.lat, item.lon])
                                    .then(setData)
                                    .finally(() => setLoading(false));
                                fetchAlerts([item.lat, item.lon]).then(
                                    setAlerts,
                                );

                                // add to recent locations
                                setRecents((prev) => {
                                    const filtered = prev.filter(
                                        (r) => r.place_id !== item.place_id,
                                    );
                                    return [item, ...filtered];
                                });

                                // Clear search bar
                                setText("");
                                setLocations([]);
                                inputRef.current.blur();
                                setSearching(false);
                            }}
                            className="flex my-2"
                        />
                    ))}
                </motion.ul>
            </div>
        </div>
    );
}

function TitleBar({ setData, setAlerts, setLoading, setSettingsOpen }) {
    const [searching, setSearching] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

    const menuRef = useRef(null); // ref for actual menu
    const menuButtonRef = useRef(null); // for the ... button to open menu

    useEffect(() => {
        // dont do anything if menu is closed
        if (!menuOpen) return;

        // if it's open prepare to close if needed
        function onPointerDown(e) {
            const inMenu = menuRef.current?.contains(e.target);
            const inButton = menuButtonRef.current?.contains(e.target);
            if (!inMenu && !inButton) setMenuOpen(false);
        }
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [menuOpen]);

    return (
        <div
            className={`transparent w-full m-0 p-3 flex text-center justify-between items-center backdrop-blur-3xl z-50 fixed ${searching ? "h-full items-start" : ""}`}
        >
            <SearchBar
                setData={setData}
                setAlerts={setAlerts}
                setLoading={setLoading}
                searching={searching}
                setSearching={setSearching}
            />
            <div className="px-2">
                {searching ? (
                    <X className="mt-2" onClick={() => setSearching(false)} />
                ) : (
                    <button
                        onClick={() => setMenuOpen((wasOpen) => !wasOpen)}
                        ref={menuButtonRef}
                    >
                        <Ellipsis />{" "}
                    </button>
                )}
            </div>
            {searching && <div className="w-full h-full" hidden></div>}
            {menuOpen && (
                <Menu ref={menuRef} hidden>
                    <MenuItem
                        icon={<Settings />}
                        name="Settings"
                        onClick={() => {
                            setSettingsOpen(true);
                            setMenuOpen(false);
                        }}
                    ></MenuItem>
                </Menu>
            )}
        </div>
    );
}

function Alerts({ alerts }) {
    if (alerts?.length === 0 || alerts === null) {
        return;
    } else {
        return (
            <div>
                <div>
                    {alerts?.map((item, index) => (
                        <Card
                            key={index}
                            title={item.title}
                            titleIcon={<TriangleAlert />}
                            contentClass="whitespace-pre-wrap"
                            allowExpand={true}
                            expandedContent={
                                <p>
                                    {item.description +
                                        "\n\n" +
                                        item.instructions}
                                </p>
                            }
                        >
                            <p className="cutoff">{item.headline}</p>
                        </Card>
                    ))}
                </div>
            </div>
        );
    }
}

function SunCard({ data }) {
    const [time, setTime] = useState(new Date());
    const [astro, setAstro] = useState(data?.astronomical);

    return (
        <Card
            title="Sun"
            titleIcon={<Sun />}
            contentClass="flex space-evenly w-full"
            allowExpand={true}
            expandedContent={
                <DetailColumn>
                    <DetailRow>
                        <Detail
                            title="Morning Golden Hour"
                            titleIcon={<Sparkles />}
                            text={astro?.sun?.morningGoldenHour}
                        />
                        <Detail
                            title="Altitude"
                            titleIcon={<SeparatorHorizontal />}
                            text={astro?.sun?.altitude + "°"}
                        />
                    </DetailRow>
                    <DetailRow>
                        <Detail
                            title="Dawn"
                            titleIcon={<SunMoon />}
                            text={astro?.sun?.dawn}
                        />
                        <Detail
                            title="Dusk"
                            titleIcon={<SunMoon />}
                            text={astro?.sun?.dusk}
                        />
                    </DetailRow>
                </DetailColumn>
            }
            titleAction={
                <div>
                    <input
                        type="datetime-local"
                        id="time"
                        value={time}
                        onChange={async (e) => {
                            setTime(e.target.value);
                            setAstro(
                                await calcAstro(
                                    data?.info?.location?.lat,
                                    data?.info?.location?.long,
                                    new Date(e.target.value),
                                ),
                            );
                        }}
                    />
                </div>
            }
        >
            <DetailColumn>
                <DetailRow>
                    <Detail
                        title="Sunrise"
                        titleIcon={<Sunrise />}
                        text={astro?.sun?.sunrise}
                    />
                    <Detail
                        title="Sunset"
                        titleIcon={<Sunset />}
                        text={astro?.sun?.sunset}
                    />
                </DetailRow>
                <DetailRow>
                    <Detail
                        title="Solar Noon"
                        titleIcon={<Sun />}
                        text={astro?.sun?.noon}
                    />
                    <Detail
                        title="Golden Hour"
                        titleIcon={<Sparkles />}
                        text={astro?.sun?.goldenHour}
                    />
                </DetailRow>
            </DetailColumn>
        </Card>
    );
}

function MoonCard({ data }) {
    const [time, setTime] = useState(new Date());
    const [astro, setAstro] = useState(data?.astronomical);

    return (
        <Card
            title="Moon"
            titleIcon={<Moon />}
            contentClass="flex space-evenly w-full"
            allowExpand={true}
            expandedContent={
                <DetailRow>
                    {" "}
                    <Detail
                        title="Distance"
                        titleIcon={<RulerDimensionLine />}
                        text={astro?.moon?.distance + " km"}
                    />
                    <Detail
                        title="Altitude"
                        titleIcon={<SeparatorHorizontal />}
                        text={astro?.moon?.altitude + "°"}
                    />
                </DetailRow>
            }
            titleAction={
                <div>
                    <input
                        type="datetime-local"
                        id="time"
                        value={time}
                        onChange={async (e) => {
                            setTime(e.target.value);
                            setAstro(
                                await calcAstro(
                                    data?.info?.location?.lat,
                                    data?.info?.location?.long,
                                    new Date(e.target.value),
                                ),
                            );
                        }}
                    />
                </div>
            }
        >
            <DetailColumn>
                <DetailRow>
                    <Detail
                        title="Moonrise"
                        titleIcon={<ArrowUpFromLine />}
                        text={astro?.moon?.moonrise}
                    />
                    <Detail
                        title="Moonset"
                        titleIcon={<ArrowDownFromLine />}
                        text={astro?.moon?.moonset}
                    />
                </DetailRow>
                <DetailRow>
                    <Detail
                        title="Phase"
                        titleIcon={<Eclipse />}
                        text={astro?.moon?.phase}
                    />{" "}
                    <Detail
                        title="Illumination"
                        titleIcon={<Lightbulb />}
                        text={astro?.moon?.illumination}
                    />
                </DetailRow>
            </DetailColumn>
        </Card>
    );
}

function Day({ data, dayIndex, Dayicon }) {
    const [expanded, setExpanded] = useState(false);

    return (
        <li className="flex flex-col mb-1.5">
            <div
                className="flex flex-row justify-between items-center px-3 pb-1"
                onClick={() => setExpanded((prev) => !prev)}
            >
                <p>{data?.days?.[dayIndex]?.name}</p>
                <Dayicon size="25" />
                <p>
                    <span>{data?.days?.[dayIndex]?.highTemp + "° / "}</span>
                    <span className="text-gray-500">
                        {data?.days?.[dayIndex]?.lowTemp + "°"}
                    </span>
                </p>
            </div>
            <div>
                {expanded ? (
                    <div className="bg-gray-500/40">
                        <p className="pt-3 px-3">
                            {data?.days?.[dayIndex]?.detailedForecast}
                        </p>
                        <p className="text-xl pt-3 pl-3 pb-1">Hourly</p>
                        <HourlyForecast data={data} dayIndex={dayIndex} />
                    </div>
                ) : (
                    <div></div>
                )}
            </div>
        </li>
    );
}

function DailyForecast({ data }) {
    return (
        <Card
            title="Daily"
            titleIcon={<CalendarDays />}
            className={"flex w-full h-auto overflow-y-scroll min-h-0"}
            contentClass="p-0!"
        >
            <ul className="p-0!">
                {data?.days?.map((item, index) => (
                    <Day
                        data={data}
                        dayIndex={index}
                        key={index}
                        Dayicon={item.icon}
                    />
                ))}
            </ul>
        </Card>
    );
}

function Hour({ data, infoShown }) {
    return (
        <li className="flex flex-col justify-evenly items-center p-2">
            <p>{formatDate(data.time)}</p>
            <data.icon size="25" className="m-3" />
            <p>
                {infoShown === "Temperature"
                    ? `${data.temperature}°`
                    : infoShown === "Precipitation"
                      ? `${data.precipitation}%`
                      : infoShown === "Feels like"
                        ? `${data.feelsLike}°`
                        : infoShown === "Wind"
                          ? `${data.wind.speed} ${data.wind.direction}`
                          : infoShown === "Description"
                            ? `${data.shortForecast}`
                            : "N/A"}
            </p>
        </li>
    );
}

function HourlyForecast({ data, dayIndex }) {
    const [infoShown, setInfoShown] = useState("Temperature");

    return (
        <div className="w-full flex-1 overflow-y-auto min-h-0">
            <select
                className="mr-5 flex justify-between align-middle absolute ml-2"
                onChange={(e) => {
                    setInfoShown(e.target.value);
                }}
            >
                <option>Temperature</option>
                <option>Feels like</option>
                <option>Precipitation</option>
                <option>Wind</option>
                <option>Description</option>
            </select>

            <ul className="flex flex-row mt-6 -ml-4">
                {data?.hours?.[dayIndex]?.hours?.map((item) => (
                    <Hour key={item?.time} data={item} infoShown={infoShown} />
                ))}
            </ul>
        </div>
    );
}

function Now({ data }) {
    const firstHour = data?.hours?.[0]?.hours?.[0];
    // Find icon to show for feels like
    const temp = firstHour?.temperature;
    const feels = firstHour?.feelsLike;
    let flIcon;
    if (temp > feels) {
        flIcon = <ThermometerSnowflake />;
    } else if (temp < feels) {
        flIcon = <ThermometerSun />;
    } else {
        flIcon = <Thermometer />;
    }
    return (
        <Card
            title="Now"
            titleIcon={<Target />}
            allowExpand={true}
            expandedContent={
                <DetailRow>
                    <Detail
                        title="Feels like"
                        titleIcon={flIcon}
                        text={feels + "°"}
                    />{" "}
                    <Detail
                        title="Wind"
                        titleIcon={<Wind />}
                        text={
                            firstHour?.wind?.speed +
                            " " +
                            firstHour?.wind?.direction
                        }
                    />
                </DetailRow>
            }
        >
            <h1>{firstHour?.temperature + "°"}</h1>
            <p>{data?.days?.[0]?.detailedForecast}</p>
        </Card>
    );
}

function Loading({ hidden }) {
    if (hidden) {
        return (
            <div className="fixed z-999 w-screen h-screen bg-transparent backdrop-blur-lg">
                <h1 className="flex items-center justify-center w-screen h-screen text-[50px]">
                    {localStorage.getItem("pro") === "true"
                        ? "SamWeather Pro"
                        : "SamWeather"}
                </h1>
            </div>
        );
    }
    return;
}

function Detail({ title, titleIcon, text }) {
    /* Use this for weather details, probably within card
    title: What it is. For example, "Sunrise"
    titleIcon: The icon to be shown next to it
    text: The text that is the actual data. */
    return (
        <div className="flex-1 flex flex-row items-center">
            <div className="scale-110">{titleIcon}</div>
            <div className="ml-4">
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                    {title}
                </p>
                <p>{text}</p>
            </div>
        </div>
    );
}

export default function App() {
    const [data, setData] = useState(null);
    const [alerts, setAlerts] = useState(null);
    const [loading, setLoading] = useState(true);
    const [settingsOpen, setSettingsOpen] = useState(false);

    // Set page title
    document.title =
        localStorage.getItem("pro") === "true"
            ? "SamWeather Pro"
            : "SamWeather";

    useEffect(() => {
        // Check if geolocation is available
        if (!navigator.geolocation) {
            // this means browser doesnt support geolocation
            console.log("Geolocation not supported");
            return;
        } else {
            // request location
            navigator.geolocation.getCurrentPosition(
                successCallback,
                errorCallback,
            );

            // this runs if user allows access
            function successCallback(position) {
                const lat = position.coords.latitude;
                const long = position.coords.longitude;
                console.log("Location success! lat", lat, "long", long);

                // and fetch weather with this
                fetchWeather([lat, long])
                    .then(setData)
                    .finally(() => setLoading(false));
                fetchAlerts([lat, long]).then(setAlerts);
            }

            // this runs if no permission
            function errorCallback(error) {
                alert(
                    "Allow SamWeather to have location access for the best experience.",
                );
                console.log("NO LOCATION ACCESS!", error);
                setLoading(false);
            }
        }
    }, []);

    return (
        <div className="relative m-0 p-0 flex flex-col overflow-hidden text-black dark:text-white">
            <Loading hidden={loading}></Loading>
            {settingsOpen && <SettingsPage setSettingsOpen={setSettingsOpen} />}
            <TitleBar
                setData={setData}
                setAlerts={setAlerts}
                setLoading={setLoading}
                setSettingsOpen={setSettingsOpen}
            ></TitleBar>
            <div className="mt-10"></div>

            <div className="fixed inset-0 -z-10">
                {data?.hours?.[0]?.hours?.[0] && data?.astronomical && (
                    <img
                        className="absolute w-full h-full inset-0 -z-10 object-cover object-center overflow-hidden"
                        src={getBg(
                            data?.hours?.[0]?.hours?.[0]?.shortForecast,
                            data?.hours?.[0]?.hours?.[0]?.isDaytime,
                            data?.astronomical,
                        )}
                    />
                )}
            </div>

            {/* Actual forecast */}
            <motion.div
                key={data?.info?.city}
                initial="hidden"
                animate="visible"
                variants={{
                    hidden: {},
                    visible: {
                        transition: {
                            staggerChildren: 0.1,
                            delay: 1.5,
                        },
                    },
                }}
                className="flex flex-col min-h-0 h-full pt-5"
            >
                <Alerts alerts={alerts} />
                <Now data={data} />
                <Card title="Hourly" titleIcon={<Clock />}>
                    <HourlyForecast data={data} dayIndex={0} />
                </Card>
                <DailyForecast data={data} />
                <SunCard data={data} />
                <MoonCard data={data} />
            </motion.div>
        </div>
    );
}
