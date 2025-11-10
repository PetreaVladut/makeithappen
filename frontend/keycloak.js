import Keycloak from 'keycloak-js';

const keycloak = new Keycloak({
    url: 'https://aai.e-uvt.ro',
    realm: 'euvt',
    clientId: 'makeithappen',
});

export default keycloak;