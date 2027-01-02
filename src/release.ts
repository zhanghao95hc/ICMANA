import manifest from '../package.json' with {type:'json'}

export const version=manifest.version
export const editionName='启航之前'
export const editionLabel=version+' · '+editionName
