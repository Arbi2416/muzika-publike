# Moduli vendas i Muzikës për ikonën e aplikacionit (mokapi 26). I shkruar në
# depo, pa paketë të shkarkuar; Expo e gjen vetë te `iphone/modules/`.
Pod::Spec.new do |s|
  s.name           = 'MuzikaIkona'
  s.version        = '1.0.0'
  s.summary        = 'Ikona e Muzikës'
  s.description    = 'Ndërron ikonën e aplikacionit me një nga ikonat alternative.'
  s.author         = 'Muzika'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.license        = { :type => 'UNLICENSED' }
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,swift}"
end
