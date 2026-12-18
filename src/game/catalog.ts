/**
 * ============================================================================
 * BREAK THE SAFE 3D — Official Rules & Challenge Unlocks Catalog
 * ============================================================================
 * Contains the 4 classic Break the Safe Agent colors, all 8 Booby Traps,
 * all 13 official Tool Cards, the 10-sided Agent Die faces, cosmetic skins
 * for Agents / Guard / Hound / Dice, and challenge milestones.
 */

import {
  AgentColorDef,
  AgentDieFace,
  AgentId,
  AgentSkinId,
  BoobyTrapType,
  ChallengeDef,
  CosmeticSkinDef,
  DiceSkinId,
  GuardSkinId,
  HoundSkinId,
  ToolCardType,
} from './types';

/**
 * Classic Break the Safe Agent movers (no built-in perks or stat modifiers).
 * Rule #9: Blue Agent goes first, play moves clockwise.
 */
export const AGENT_COLORS: Record<AgentId, AgentColorDef> = {
  blue: {
    id: 'blue',
    name: 'Agent Blue',
    shortName: 'Blue',
    accentHex: '#1e50a2',
    accentNum: 0x1e50a2,
    coatNum: 0x1d438a,
    silhouette: 'fedora',
  },
  yellow: {
    id: 'yellow',
    name: 'Agent Yellow',
    shortName: 'Yellow',
    accentHex: '#d98a16',
    accentNum: 0xd98a16,
    coatNum: 0xb87010,
    silhouette: 'goggles',
  },
  red: {
    id: 'red',
    name: 'Agent Red',
    shortName: 'Red',
    accentHex: '#c92a1e',
    accentNum: 0xc92a1e,
    coatNum: 0x9e2118,
    silhouette: 'beret',
  },
  green: {
    id: 'green',
    name: 'Agent Green',
    shortName: 'Green',
    accentHex: '#157f4d',
    accentNum: 0x157f4d,
    coatNum: 0x13633d,
    silhouette: 'monocle',
  },
};

export const AGENT_LIST: AgentColorDef[] = [
  AGENT_COLORS.blue,
  AGENT_COLORS.yellow,
  AGENT_COLORS.red,
  AGENT_COLORS.green,
];

export const BOOBY_TRAP_INFO: Record<
  BoobyTrapType,
  { name: string; requiredTool: ToolCardType | 'two_agents'; color: string; hint: string }
> = {
  poison_gas: {
    name: 'Poison Gas',
    requiredTool: 'gas_mask',
    color: '#65a30d',
    hint: 'Disarm with Gas Mask',
  },
  killer_bees: {
    name: 'Killer Bees',
    requiredTool: 'bug_spray',
    color: '#ca8a04',
    hint: 'Disarm with Bug Spray',
  },
  heat_sensor: {
    name: 'Heat Sensor',
    requiredTool: 'ice_suit',
    color: '#ea580c',
    hint: 'Disarm with Ice Suit',
  },
  barbed_wire: {
    name: 'Barbed Wire',
    requiredTool: 'wire_cutters',
    color: '#64748b',
    hint: 'Disarm with Wire Cutters',
  },
  laser_web: {
    name: 'Laser Web',
    requiredTool: 'deflection_mirror',
    color: '#dc2626',
    hint: 'Disarm with Deflection Mirror',
  },
  glass_case: {
    name: 'Glass Case',
    requiredTool: 'glass_cutter',
    color: '#0284c7',
    hint: 'Disarm with Glass Cutter',
  },
  ring_of_fire: {
    name: 'Ring of Fire',
    requiredTool: 'robot',
    color: '#f97316',
    hint: 'Defeat with Robot (destroys Robot)',
  },
  heavy_weight: {
    name: '500-Pound Weight',
    requiredTool: 'two_agents',
    color: '#57534e',
    hint: 'Requires 2 Agents in the room',
  },
};

export const TOOL_CARD_DEFS: Record<
  ToolCardType,
  { name: string; description: string; disarms?: BoobyTrapType; category: 'disarm' | 'utility' | 'robot' }
> = {
  gas_mask: {
    name: 'The Gas Mask',
    description: 'Protects you from the Poison Gas.',
    disarms: 'poison_gas',
    category: 'disarm',
  },
  bug_spray: {
    name: 'Bug Spray',
    description: 'Eliminates the Killer Bees.',
    disarms: 'killer_bees',
    category: 'disarm',
  },
  ice_suit: {
    name: 'Ice Suit',
    description: 'Neutralizes the Heat Sensor.',
    disarms: 'heat_sensor',
    category: 'disarm',
  },
  wire_cutters: {
    name: 'Wire Cutters',
    description: 'Cuts the Barbed Wire.',
    disarms: 'barbed_wire',
    category: 'disarm',
  },
  deflection_mirror: {
    name: 'Deflection Mirror',
    description: 'Deflects the Laser Web.',
    disarms: 'laser_web',
    category: 'disarm',
  },
  glass_cutter: {
    name: 'Glass Cutter',
    description: 'Opens the Glass Case.',
    disarms: 'glass_case',
    category: 'disarm',
  },
  robot: {
    name: 'Robot',
    description: 'Pass 1 Tool Card to another agent on your turn, or defeat Ring of Fire (destroyed after).',
    disarms: 'ring_of_fire',
    category: 'robot',
  },
  telephone: {
    name: 'Telephone',
    description: 'Sends Guard back to his Desk.',
    category: 'utility',
  },
  bone: {
    name: 'Bone',
    description: 'Sends the Dog back to his Kennel.',
    category: 'utility',
  },
  radio_jammer: {
    name: 'Radio Jammer',
    description: 'Moves the Guard BACKWARDS the number rolled on the Guard/Dog die.',
    category: 'utility',
  },
  dog_whistle: {
    name: 'Dog Whistle',
    description: 'Moves the Dog BACKWARDS the number rolled on the Guard/Dog die.',
    category: 'utility',
  },
  jet_board: {
    name: 'Jet Board',
    description: 'Lets you double your roll on that turn.',
    category: 'utility',
  },
  lock_pick: {
    name: 'Lock Pick',
    description: 'Opens the Jail from inside, releasing all jailed agents (ends turn).',
    category: 'utility',
  },
};

/**
 * Official 10-sided Agent Die faces:
 * 7 numeric values (3, 4, 5, 6, 7, 8, 10) + Guard + Dog + Unlock
 */
export const AGENT_DIE_FACES: AgentDieFace[] = [
  { kind: 'move', value: 3, label: '3' },
  { kind: 'move', value: 4, label: '4' },
  { kind: 'move', value: 5, label: '5' },
  { kind: 'move', value: 6, label: '6' },
  { kind: 'move', value: 7, label: '7' },
  { kind: 'move', value: 8, label: '8' },
  { kind: 'move', value: 10, label: '10' },
  { kind: 'guard', label: 'GUARD' },
  { kind: 'dog', label: 'DOG' },
  { kind: 'unlock', label: 'UNLOCK' },
];

// ============================================================================
// UNLOCKABLE COSMETIC SKINS (1 default per category + challenge unlocks)
// ============================================================================

export const AGENT_SKINS: CosmeticSkinDef<AgentSkinId>[] = [
  {
    id: 'classic_enamel',
    category: 'agent',
    name: 'Classic Enamel',
    description: 'Original color-coded tabletop spy coats with warm brass bases.',
    unlockRequirement: 'Unlocked by default',
    swatchHex: '#1e50a2',
    accentHex: '#d4a446',
  },
  {
    id: 'stealth_obsidian',
    category: 'agent',
    name: 'Stealth Obsidian',
    description: 'Matte carbon tactical suits with high-contrast colored trim.',
    unlockRequirement: 'Win a mission with 0 captures (Ghost Protocol)',
    swatchHex: '#181b20',
    accentHex: '#38bdf8',
  },
  {
    id: 'tuxedo_noir',
    category: 'agent',
    name: 'Tuxedo Noir',
    description: 'Crisp ivory dress shirts, tailored black jackets, and colored ties.',
    unlockRequirement: 'Earn Instructor Rank or better (50%+ time left)',
    swatchHex: '#f6f2e8',
    accentHex: '#181b20',
  },
  {
    id: 'gold_bullion',
    category: 'agent',
    name: 'Gold Bullion',
    description: 'Solid metallic 24k bullion miniatures with enameled identity rings.',
    unlockRequirement: 'Beat all 3 Facility Blueprints',
    swatchHex: '#d4a02c',
    accentHex: '#fef08a',
  },
];

export const GUARD_SKINS: CosmeticSkinDef<GuardSkinId>[] = [
  {
    id: 'security_blue',
    category: 'guard',
    name: 'Security Blue',
    description: 'Classic dark navy security uniform with brass badge and warm flashlight.',
    unlockRequirement: 'Unlocked by default',
    swatchHex: '#1e293b',
    accentHex: '#f59e0b',
  },
  {
    id: 'tactical_crimson',
    category: 'guard',
    name: 'Tactical Crimson',
    description: 'High-alert vermilion armor plating with red laser searchlight.',
    unlockRequirement: 'Use Telephone or Radio Jammer on the Guard and win',
    swatchHex: '#991b1b',
    accentHex: '#ef4444',
  },
  {
    id: 'gilded_warden',
    category: 'guard',
    name: 'Gilded Warden',
    description: 'Ceremonial vault warden uniform in emerald wool and polished brass.',
    unlockRequirement: 'Beat Meridian Treasury',
    swatchHex: '#14453a',
    accentHex: '#eab308',
  },
];

export const HOUND_SKINS: CosmeticSkinDef<HoundSkinId>[] = [
  {
    id: 'classic_doberman',
    category: 'hound',
    name: 'Classic Doberman',
    description: 'Sleek charcoal & brass guard dog with crimson optic scanner.',
    unlockRequirement: 'Unlocked by default',
    swatchHex: '#292524',
    accentHex: '#d97706',
  },
  {
    id: 'arctic_husky',
    category: 'hound',
    name: 'Arctic Husky',
    description: 'Frost-ivory chassis with cobalt collar and icy blue optic visor.',
    unlockRequirement: 'Win a mission with 0 Hound captures across the squad',
    swatchHex: '#e2e8f0',
    accentHex: '#2563eb',
  },
  {
    id: 'clockwork_brass',
    category: 'hound',
    name: 'Clockwork Brass',
    description: 'Automaton bronze hound forged in the Alpine citadel.',
    unlockRequirement: 'Beat Clockwork Citadel',
    swatchHex: '#b45309',
    accentHex: '#facc15',
  },
];

export const DICE_SKINS: CosmeticSkinDef<DiceSkinId>[] = [
  {
    id: 'ivory_brass',
    category: 'dice',
    name: 'Archival Ivory',
    description: 'Matte bone-ivory dice with carbon borders and vermilion pips.',
    unlockRequirement: 'Unlocked by default',
    swatchHex: '#f6f2e8',
    accentHex: '#d93829',
  },
  {
    id: 'sapphire_blueprint',
    category: 'dice',
    name: 'Blueprint Cobalt',
    description: 'Anodized drafting-blue dice with crisp architectural ivory markings.',
    unlockRequirement: 'Win your first mission (First Breach)',
    swatchHex: '#163567',
    accentHex: '#f6f2e8',
  },
  {
    id: 'signal_vermilion',
    category: 'dice',
    name: 'Signal Vermilion',
    description: 'Bold lacquered vermilion dice with stark bone numerals.',
    unlockRequirement: 'Disarm 4+ Booby Traps in a single mission',
    swatchHex: '#c92a1e',
    accentHex: '#f6f2e8',
  },
  {
    id: 'gold_filigree',
    category: 'dice',
    name: 'Vault Gold',
    description: 'Brushed 24k gold alloy dice with deep carbon engravings.',
    unlockRequirement: 'Win with 60%+ time remaining (Beat the Clock)',
    swatchHex: '#d9a441',
    accentHex: '#181b20',
  },
];

// ============================================================================
// 10 SERVICE CHALLENGES (Replace Credits with Real Skin & Map Unlocks!)
// ============================================================================

export const CHALLENGES: ChallengeDef[] = [
  {
    id: 'first_breach',
    title: 'First Breach',
    description: 'Crack the Safe and win your first Break the Safe mission.',
    rewardLabel: 'Blueprint Cobalt Dice + Meridian Treasury',
  },
  {
    id: 'meridian_cleared',
    title: 'Treasury Breaker',
    description: 'Complete a mission inside Meridian Treasury.',
    rewardLabel: 'Gilded Warden Guard + Clockwork Citadel',
  },
  {
    id: 'citadel_cleared',
    title: 'Citadel Master',
    description: 'Complete a mission inside Clockwork Citadel.',
    rewardLabel: 'Clockwork Brass Hound',
  },
  {
    id: 'all_maps_cleared',
    title: 'Master Breaker',
    description: 'Beat all 3 Facility Blueprints.',
    rewardLabel: 'Gold Bullion Agent Skin',
  },
  {
    id: 'ghost_protocol',
    title: 'Ghost Protocol',
    description: 'Win a mission without your agent ever going to Jail.',
    rewardLabel: 'Stealth Obsidian Agent Skin',
  },
  {
    id: 'instructor_rank',
    title: 'Instructor Rank',
    description: 'Win a mission with 50% or more time remaining on the Safe clock.',
    rewardLabel: 'Tuxedo Noir Agent Skin',
  },
  {
    id: 'beat_the_clock',
    title: 'Beat the Clock',
    description: 'Stop the Safe countdown with 60% or more time remaining.',
    rewardLabel: 'Vault Gold Dice',
  },
  {
    id: 'trap_specialist',
    title: 'Trap Specialist',
    description: 'Disarm at least 4 Booby Traps across the squad in a single mission.',
    rewardLabel: 'Signal Vermilion Dice',
  },
  {
    id: 'guard_outsmarted',
    title: 'Signal Jammed',
    description: 'Use Telephone or Radio Jammer on the Patrol Guard and win.',
    rewardLabel: 'Tactical Crimson Guard Skin',
  },
  {
    id: 'hound_evaded',
    title: 'Scentless',
    description: 'Win a mission without any squad agent being caught by the Guard Dog.',
    rewardLabel: 'Arctic Husky Hound Skin',
  },
];
