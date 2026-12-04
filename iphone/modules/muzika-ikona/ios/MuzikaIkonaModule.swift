// IKONA E MUZIKËS (mokapi 26, AB 27 nën: «ikonat në një buton që dalin gjithë
// ikonat nga ku mund të zgjedhësh»).
//
// iPhone-i e ndërron ikonën vetëm me ikona që janë BRENDA aplikacionit:
// plugins/withIkonat.js i fut si «Ikona-<id>.appiconset» te Images.xcassets dhe
// i emëron te ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES; Xcode-i i shkruan
// vetë te Info.plist (CFBundleAlternateIcons). `nil` = ikona kryesore (Indigo).
// Pas ndryshimit iPhone-i nxjerr vetë një dritare të vogël («OK») — s'hiqet dot.
import ExpoModulesCore
import UIKit

public class MuzikaIkonaModule: Module {
  public func definition() -> ModuleDefinition {
    Name("MuzikaIkona")

    AsyncFunction("mundet") { () -> Bool in
      return UIApplication.shared.supportsAlternateIcons
    }.runOnQueue(.main)

    // Emri i ikonës alternative që shihet, ose nil kur është ajo kryesore.
    AsyncFunction("emri") { () -> String? in
      return UIApplication.shared.alternateIconName
    }.runOnQueue(.main)

    AsyncFunction("vendos") { (emri: String?, promise: Promise) in
      let app = UIApplication.shared
      guard app.supportsAlternateIcons else {
        promise.reject("ERR_IKONA_PA", "Ky iPhone s'e ndërron dot ikonën.")
        return
      }
      // E njëjta: pa e thirrur (iPhone-i do të nxirrte sërish dritaren «OK»).
      if app.alternateIconName == emri {
        promise.resolve()
        return
      }
      app.setAlternateIconName(emri) { gabimi in
        if let gabimi = gabimi {
          promise.reject("ERR_IKONA", gabimi.localizedDescription)
        } else {
          promise.resolve()
        }
      }
    }.runOnQueue(.main)
  }
}
