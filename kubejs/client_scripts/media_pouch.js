ItemEvents.modifyTooltips(event => {
    event.modify('kubejs:media_pouch', tooltip => {
        tooltip.add(Text.of('Right-click with Malum Spirits to charge').darkGray())
    })
})