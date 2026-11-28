"""Day/night cycle and weather state."""

from __future__ import annotations

from dataclasses import dataclass
from random import Random
from typing import Any


@dataclass
class EnvironmentState:
    """World clock, day/night phase, and atmospheric conditions."""

    day: int = 1
    tick_in_day: int = 6  # Start Eden in pleasant morning light
    ticks_per_day: int = 24
    phase: str = "day"  # dawn | day | dusk | night
    weather: str = "clear"  # clear | rain | drought
    rainfall: float = 0.55
    temperature: float = 21.0
    forced_weather_ticks: int = 0

    def advance(self, rng: Random) -> str | None:
        """Advance time by one tick and return weather change string if changed."""
        self.tick_in_day += 1
        if self.tick_in_day >= self.ticks_per_day:
            self.tick_in_day = 0
            self.day += 1

        ratio = self.tick_in_day / self.ticks_per_day
        if ratio < 0.2:
            self.phase = "dawn"
            base_temp = 17.0
        elif ratio < 0.65:
            self.phase = "day"
            base_temp = 23.0
        elif ratio < 0.8:
            self.phase = "dusk"
            base_temp = 19.0
        else:
            self.phase = "night"
            base_temp = 14.0

        prev_weather = self.weather
        if self.forced_weather_ticks > 0:
            self.forced_weather_ticks -= 1
            if self.forced_weather_ticks == 0 and self.weather == "drought":
                self.weather = "clear"
        else:
            roll = rng.random()
            if self.weather == "clear" and roll < 0.025:
                self.weather = "rain"
            elif self.weather == "rain" and roll < 0.08:
                self.weather = "clear"
            elif self.weather == "drought" and roll < 0.04:
                self.weather = "clear"

        if self.weather == "rain":
            self.rainfall = min(1.0, self.rainfall + 0.08)
            self.temperature = round(base_temp - 2.5, 1)
        elif self.weather == "drought":
            self.rainfall = max(0.05, self.rainfall - 0.06)
            self.temperature = round(base_temp + 6.5, 1)
        else:
            self.rainfall = max(0.35, min(0.7, self.rainfall + (0.5 - self.rainfall) * 0.1))
            self.temperature = round(base_temp, 1)

        if self.weather != prev_weather:
            return self.weather
        return None

    def to_dict(self) -> dict[str, Any]:
        return {
            "day": self.day,
            "tick_in_day": self.tick_in_day,
            "ticks_per_day": self.ticks_per_day,
            "phase": self.phase,
            "weather": self.weather,
            "rainfall": self.rainfall,
            "temperature": self.temperature,
            "forced_weather_ticks": self.forced_weather_ticks,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> EnvironmentState:
        return cls(
            day=int(data.get("day", 1)),
            tick_in_day=int(data.get("tick_in_day", 6)),
            ticks_per_day=int(data.get("ticks_per_day", 24)),
            phase=str(data.get("phase", "day")),
            weather=str(data.get("weather", "clear")),
            rainfall=float(data.get("rainfall", 0.55)),
            temperature=float(data.get("temperature", 21.0)),
            forced_weather_ticks=int(data.get("forced_weather_ticks", 0)),
        )
