// Public branding; old production origins stay accepted for existing visitors.
export const BOBBLAB_URL='https://bobblab.com'
export const productionOrigins=Object.freeze(['https://skills-lab-production.up.railway.app','https://skills.scribblers.au','https://scribblab.scribblers.au',BOBBLAB_URL])
export function publicAppUrlFor(configuredUrl){
 return productionOrigins.includes(configuredUrl)?BOBBLAB_URL:configuredUrl
}
