import Keycloak from 'keycloak-js';

const config = {
    url: 'https://aai.e-uvt.ro',
    realm: 'euvt',
    clientId: 'makeithappen',
};

let currentInstance = null;

export async function initKeycloakForRedirect(initOptions = {}) {
    const instance = new Keycloak(config);
    await instance.init({
        checkLoginIframe: false,
        flow: 'standard',
        pkceMethod: 'S256',
        ...initOptions,
    });
    currentInstance = instance;
    return instance;
}

export function getKeycloakInstance() {
    return currentInstance;
}

const keycloakProxy = new Proxy(
    {},
    {
        get(_, prop) {
            return currentInstance != null && prop in currentInstance
                ? typeof currentInstance[prop] === 'function'
                    ? currentInstance[prop].bind(currentInstance)
                    : currentInstance[prop]
                : undefined;
        },
    }
);

export default keycloakProxy;
