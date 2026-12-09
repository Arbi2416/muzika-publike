# Moduli vendas i Muzikës për «Dosjet» (mokapi 34): shikuesi i iPhone-it. I shkruar në
# depo, pa paketë të shkarkuar; Expo e gjen vetë te `iphone/modules/`.
Pod::Spec.new do |s|
  s.name           = 'MuzikaShikuesi'
  s.version        = '1.0.0'
  s.summary        = 'Shikuesi i Muzikës'
  s.description    = 'Hap PDF, foto, Word… me shikuesin e iPhone-it (Quick Look).'
  s.author         = 'Muzika'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.license        = { :type => 'UNLICENSED' }
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'QuickLook'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,swift}"
end
