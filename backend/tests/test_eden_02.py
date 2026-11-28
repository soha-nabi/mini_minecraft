"""Tests for Eden 0.2 living inhabitants: traits, skills, schedules, and social bonds."""

from app.simulation import SimulationEngine, generate_eden_world


def test_eden_02_agents_have_traits_and_skills() -> None:
    world = generate_eden_world(seed=42)
    assert len(world.agents) == 20

    for agent in world.agents:
        # Personality traits in [0, 1]
        assert 0.0 <= agent.traits.industriousness <= 1.0
        assert 0.0 <= agent.traits.sociability <= 1.0
        assert 0.0 <= agent.traits.caution <= 1.0
        assert 0.0 <= agent.traits.ambition <= 1.0

        # Trade skill proficiencies
        assert agent.skills.farming >= 0.0
        assert agent.skills.woodcutting >= 0.0
        assert agent.skills.building >= 0.0
        assert agent.skills.foraging >= 0.0


def test_circadian_routines_align_with_day_phases() -> None:
    world = generate_eden_world(seed=42)
    engine = SimulationEngine(world)

    # Run through full 24-tick cycle and inspect routines
    routines_seen = set()
    for _ in range(25):
        engine.step()
        for a in world.agents:
            routines_seen.add(a.schedule_routine)

    assert {"night_rest", "morning_labor", "midday_trade", "evening_social"}.issubset(routines_seen)


def test_skills_gain_experience_through_work() -> None:
    world = generate_eden_world(seed=101)
    engine = SimulationEngine(world)

    initial_skills = {
        a.id: (a.skills.farming + a.skills.woodcutting + a.skills.building + a.skills.foraging)
        for a in world.agents
    }

    for _ in range(35):
        engine.step()

    total_gains = sum(
        (a.skills.farming + a.skills.woodcutting + a.skills.building + a.skills.foraging) - initial_skills[a.id]
        for a in world.agents
    )
    assert total_gains > 0.0, "Inhabitants should accumulate trade skill XP from gathering and building"


def test_social_relationships_evolve() -> None:
    world = generate_eden_world(seed=42)
    engine = SimulationEngine(world)

    # Let inhabitants live together in Eden for 40 ticks
    for _ in range(40):
        engine.step()

    # Check that at least some inhabitants formed positive social bonds
    has_bonds = any(
        len(a.relationships) > 0 and any(val > 0.0 for val in a.relationships.values())
        for a in world.agents
    )
    assert has_bonds, "Inhabitants should form positive relationships through cooperation or fireside socializing"
