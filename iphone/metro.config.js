// Metro: telefoni lexon rregullat te ../perbashket DREJTPËRDREJT — të njëjtët
// skedarë që lexon kompjuteri dhe që provohen me node. Pa kopje.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.watchFolders = [...(config.watchFolders || []), path.resolve(__dirname, '..', 'perbashket')];

// Zërat e meditimit (mokapi 45): perbashket/meditimi/*.opus hyjnë te paketa.
config.resolver.assetExts = [...new Set([...(config.resolver.assetExts || []), 'opus'])];
// Një skedar zëri jashtë iphone/ kërkon «react-native/asset-registry» nga dosja e vet: le ta gjejë këtu.
config.resolver.nodeModulesPaths = [...new Set([...(config.resolver.nodeModulesPaths || []), path.resolve(__dirname, 'node_modules')])];

module.exports = config;
