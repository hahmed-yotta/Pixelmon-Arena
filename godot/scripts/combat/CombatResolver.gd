extends RefCounted
class_name CombatResolver

## Centralized Combat 2.0 Damage, Poise, Counter-Hit, Elemental Primer-Detonator,
## Anti-Spam Reflect Barrier, and Sea of Stars Spell-Break resolver.

static func apply_hit(
	attacker: Fighter,
	defender: Fighter,
	base_damage: float,
	move_type: String,
	hit_kind: String = "basic", # "basic" | "standard" | "signature" | "dash"
	poise_dmg: float = 4.0,
	knockback_dir: Vector2 = Vector2.ZERO,
	knockback_force: float = 120.0
) -> Dictionary:
	var result := {
		"hit": false,
		"damage": 0.0,
		"counter": false,
		"perfect_dodge": false,
		"spell_break": false,
		"bounced": false,
		"reaction": "",
		"type_mult": 1.0,
		"poise_broken": false,
	}

	if attacker == null or defender == null or defender.hp <= 0.0:
		return result

	# 1. Shadow Step Perfect Dodge check (i-frames during Dodge Dash)
	if defender.dash_iframes > 0.0:
		result["perfect_dodge"] = true
		defender.trigger_perfect_dodge()
		return result

	# 2. Sea of Stars Multi-Pip Spell-Break check on Boss Signature Channel
	if defender.is_spell_break_channeling:
		if hit_kind == "basic":
			result["bounced"] = true
			return result
		else:
			defender.spell_break_locks = maxi(0, defender.spell_break_locks - 1)
			if defender.spell_break_locks <= 0:
				result["spell_break"] = true
				defender.trigger_spell_break(attacker)
				defender.spell_break_locks = defender.spell_break_max_locks
			else:
				result["lock_cracked"] = true
				SynthAudio.play_glint()

	# 3. Type Effectiveness
	var def_data := GameData.get_fighter(defender.fighter_id)
	var def_type := str(def_data.get("type", "NORMAL"))
	if defender.is_mega and def_data.has("mega"):
		def_type = str(def_data["mega"].get("type", def_type))
	var type_mult := GameData.get_type_mult(move_type, def_type)
	result["type_mult"] = type_mult

	# 4. Counter-Hit (+25% dmg & 2x poise break on startup/whiff/boss-telegraph)
	var is_counter := defender.fsm.is_counter_vulnerable() or defender.is_boss_telegraphing
	if is_counter:
		result["counter"] = true

	# 5. Archetype Passives, Counter-Cast & Live Trainer Buffs + Ace Synergy
	var dmg := base_damage * type_mult
	if is_counter:
		dmg *= 1.25
	if attacker.counter_cast_timer > 0.0:
		dmg *= 1.25
		attacker.counter_cast_timer = 0.0
	if attacker.has_ace_synergy:
		dmg *= 1.08
	if attacker.trainer_id == "red" and (hit_kind == "standard" or hit_kind == "signature"):
		dmg *= 1.12
	elif attacker.trainer_id == "giovanni" and hit_kind != "basic":
		dmg *= 1.15
		knockback_force *= 1.15
	elif attacker.trainer_id == "cynthia" and (is_counter or type_mult > 1.0):
		dmg *= 1.15
	if attacker.fighter_id == "charizard" and attacker.hp <= attacker.max_hp * 0.40 and move_type == "FIRE":
		dmg *= 1.22 # Blaze passive
	if defender.fighter_id == "blastoise" and defender.fsm.phase == FrameStateMachine.Phase.DASH:
		dmg *= 0.65 # Shell Poise armor during Rapid Spin

	# Boss Super Armor chip during normal telegraphs or Vulnerable/Staggered punish
	if not defender.is_player:
		if defender.is_boss_staggered:
			dmg *= 1.30
		elif defender.is_boss_telegraphing and not result["spell_break"]:
			dmg *= 0.48

	# 6. Primer-Detonator Elemental Reactions + Frostbite Shatter
	if defender.frost_slow_timer > 0.0 and hit_kind != "basic":
		defender.frost_slow_timer = 0.0
		dmg *= 1.35
		result["reaction"] = "SHATTER"
	else:
		var reaction := _resolve_elemental_reaction(defender, move_type)
		if not reaction.is_empty():
			result["reaction"] = reaction
			if attacker.trainer_id == "blue":
				dmg *= 1.20 # Blue: +20% Reaction damage
			match reaction:
				"VAPORIZE":
					dmg *= 1.30
				"MIND MELT":
					dmg *= 1.18
					defender.fsm.apply_hitstun(0.50)
				"OVERLOAD":
					dmg *= 1.22
					poise_dmg *= 2.0
					knockback_force *= 1.35
				"ELECTRO-CHARGE":
					dmg *= 1.12
					defender.electro_charge_ticks = 3
					defender.electro_charge_timer = 0.48
				"BLOOM":
					dmg *= 1.15
					if defender.arena != null:
						defender.arena.spawn_bloom_pod(defender.global_position, attacker, defender)
				"WILDFIRE":
					dmg *= 1.15
					if defender.arena != null:
						defender.arena.spawn_wildfire_ring(defender.global_position, attacker, defender)
				"FROSTBITE":
					dmg *= 1.15
					defender.frost_slow_timer = 1.25
				_:
					dmg *= 1.22

	dmg = maxf(2.0, roundf(dmg))
	defender.take_damage(dmg, knockback_dir * knockback_force, is_counter)
	attacker.fsm.confirm_hit()
	attacker.add_ult_charge(7.5 if hit_kind == "basic" else (14.0 if hit_kind == "standard" else 0.0))

	# 7. Boss Poise / Super-Armor & Anti-Spam tracking
	if not defender.is_player:
		var p_dmg := poise_dmg * (2.0 if is_counter else 1.0)
		if defender.apply_poise_damage(p_dmg):
			result["poise_broken"] = true
		if hit_kind == "basic":
			defender.consecutive_basic_hits += 1
		else:
			defender.consecutive_basic_hits = 0

	# Micro-hitstop on Counter-Hits, Finishers, Standard/Signature
	if is_counter or hit_kind != "basic" or result["spell_break"]:
		attacker.fsm.trigger_hitstop(3 if (is_counter or result["spell_break"]) else 2)

	SynthAudio.play_hit(is_counter)
	result["hit"] = true
	result["damage"] = dmg
	return result

static func _resolve_elemental_reaction(defender: Fighter, incoming_type: String) -> String:
	if incoming_type == "NORMAL":
		return ""
	var prev := defender.primed_element
	if prev.is_empty() or prev == incoming_type or defender.primed_timer <= 0.0:
		defender.primed_element = incoming_type
		defender.primed_timer = 4.0
		return ""

	var pair := [prev, incoming_type]
	pair.sort()
	var key := "%s+%s" % [pair[0], pair[1]]
	defender.primed_element = ""
	defender.primed_timer = 0.0
	match key:
		"FIRE+WATER":
			return "VAPORIZE"
		"FIRE+PSYCHIC", "PSYCHIC+WATER":
			return "MIND MELT"
		"ELECTRIC+WATER":
			return "ELECTRO-CHARGE"
		"ELECTRIC+FIRE":
			return "OVERLOAD"
		"GRASS+WATER":
			return "BLOOM"
		"FIRE+GRASS":
			return "WILDFIRE"
		"ICE+WATER":
			return "FROSTBITE"
		_:
			return "RESONANCE NOVA"
