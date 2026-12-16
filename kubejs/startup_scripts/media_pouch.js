const ItemMediaBattery = Java.loadClass('at.petrak.hexcasting.common.items.magic.ItemMediaBattery')
const ItemProperties = Java.loadClass('net.minecraft.world.item.Item$Properties')
const Rarity = Java.loadClass('net.minecraft.world.item.Rarity')

StartupEvents.registry('item', event => {
    event.createCustom('media_pouch', () => {
        return new ItemMediaBattery(
            new ItemProperties()
                .stacksTo(1)
                .rarity(Rarity.RARE)
        )
    })
})

const ItemStackedOnOtherEvent = Java.loadClass('net.neoforged.neoforge.event.ItemStackedOnOtherEvent')

const DUST_UNIT = 10000
const MAX_DUST = 640
const MAX_MEDIA = MAX_DUST * DUST_UNIT // 6,400,000

const DEFAULT_DUST_PER_SPIRIT = 0.25

const SPIRIT_MEDIA_VALUES = {
    'malum:sacred_spirit': 0.5 * DUST_UNIT,
    'malum:wicked_spirit': 0.25 * DUST_UNIT,
    'malum:arcane_spirit': 0.25 * DUST_UNIT,
    'malum:eldritch_spirit': 0.25 * DUST_UNIT,
    'malum:aerial_spirit': 0.25 * DUST_UNIT,
    'malum:aqueous_spirit': 0.5 * DUST_UNIT,
    'malum:earthen_spirit': 0.25 * DUST_UNIT,
    'malum:infernal_spirit': 0.25 * DUST_UNIT,
}

function getSpiritMediaValue(itemStack) {
    if (SPIRIT_MEDIA_VALUES[itemStack.id]) {
        return SPIRIT_MEDIA_VALUES[itemStack.id]
    }
    if (itemStack.hasTag('malum:spirits') || (itemStack.id.startsWith('malum:') && itemStack.id.endsWith('_spirit'))) {
        return DEFAULT_DUST_PER_SPIRIT * DUST_UNIT
    }
    return 0
}

NativeEvents.onEvent(ItemStackedOnOtherEvent, event => {
    let carried = event.carriedItem       // Przedmiot na kursorze myszy
    let stackedOn = event.stackedOnItem   // Przedmiot w slocie ekwipunku
    let player = event.player
    let clickAction = event.clickAction

    if (clickAction.name() !== 'SECONDARY') return

    // Ustalamy, który przedmiot to sakiewka, a który to dusza (działa w obie strony)
    let pouchStack = null
    let spiritStack = null

    if (stackedOn.id === 'kubejs:media_pouch') {
        pouchStack = stackedOn
        spiritStack = carried
    } else if (carried.id === 'kubejs:media_pouch') {
        pouchStack = carried
        spiritStack = stackedOn
    } else {
        return
    }

    if (spiritStack.isEmpty() || spiritStack.id === 'malum:umbral_spirit') return

    let mediaPerItem = getSpiritMediaValue(spiritStack)
    if (mediaPerItem <= 0) return

    let batteryItem = pouchStack.getItem()
    let currentMedia = batteryItem.getMedia(pouchStack)
    let spaceLeft = MAX_MEDIA - currentMedia

    if (spaceLeft <= 0) return

    let maxItemsThatFit = Math.ceil(spaceLeft / mediaPerItem)
    let itemsToConsume = Math.min(spiritStack.count, maxItemsThatFit)
    if (itemsToConsume <= 0) return

    let newMedia = Math.min(MAX_MEDIA, currentMedia + (itemsToConsume * mediaPerItem))

    if (batteryItem.getMaxMedia(pouchStack) < MAX_MEDIA) {
        batteryItem.withMedia(pouchStack, newMedia, MAX_MEDIA)
    } else {
        batteryItem.setMedia(pouchStack, newMedia)
    }

    spiritStack.shrink(itemsToConsume)

    if (carried.id === 'kubejs:media_pouch') {
        event.carriedSlotAccess.set(pouchStack)
        event.slot.set(spiritStack)
    } else {
        event.carriedSlotAccess.set(spiritStack)
        event.slot.set(pouchStack)
    }
    event.slot.setChanged()

    if (player.level.isClientSide()) {
        player.playSound('minecraft:item.armor.equip_generic', 1.0, 1.2)
    }

    event.setCanceled(true)
})