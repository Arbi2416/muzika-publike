// Metro: telefoni lexon rregullat te ../perbashket DREJTPËRDREJT — të njëjtët
// skedarë që lexon kompjuteri dhe që provohen me node. Pa kopje.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.watchFolders = [...(config.watchFolders || []), path.resolve(__dirname, '..', 'perbashket')];

module.exports = config;
