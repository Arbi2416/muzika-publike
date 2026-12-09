// SHIKUESI I MUZIKËS (mokapi 34, AB 8 dhjetor: «të kem foldera… video, audio
// ose pdf files… ti hap ose ti luaj»).
//
// «Dosjet» hapin PDF-të, fotot, Word-in, Excel-in… me shikuesin e vetë
// iPhone-it (QLPreviewController = Quick Look): zmadhim, kërkim, faqet,
// «Ndaje». Të gjithë skedarët që hapen kështu në një dosje i jepen bashkë, që
// gishti të kalojë nga njëri te tjetri. Skedarët s'preken: shënimet (markup)
// janë të fikura.
import ExpoModulesCore
import QuickLook
import UIKit

final class BurimiIShikuesit: NSObject, QLPreviewControllerDataSource, QLPreviewControllerDelegate {
  let adresat: [URL]
  var kurMbyllet: (() -> Void)?

  init(_ adresat: [URL]) {
    self.adresat = adresat
  }

  func numberOfPreviewItems(in controller: QLPreviewController) -> Int {
    return adresat.count
  }

  func previewController(_ controller: QLPreviewController, previewItemAt index: Int) -> QLPreviewItem {
    return adresat[index] as NSURL
  }

  func previewController(_ controller: QLPreviewController, editingModeFor previewItem: QLPreviewItem) -> QLPreviewItemEditingMode {
    return .disabled
  }

  func previewControllerDidDismiss(_ controller: QLPreviewController) {
    kurMbyllet?()
  }
}

public class MuzikaShikuesiModule: Module {
  private var burimi: BurimiIShikuesit?

  public func definition() -> ModuleDefinition {
    Name("MuzikaShikuesi")

    Events("mbyllur")

    // A e hap dot iPhone-i këtë skedar? (lloji, jo vetëm zgjerimi)
    AsyncFunction("mundet") { (uri: String) -> Bool in
      guard let u = URL(string: uri) else { return false }
      return QLPreviewController.canPreview(u as NSURL)
    }.runOnQueue(.main)

    // Hap `uris` (adresa file://), duke nisur te `indeksi`. Përfundon kur shfaqet.
    AsyncFunction("hap") { (uris: [String], indeksi: Int, promise: Promise) in
      let adresat = uris.compactMap { URL(string: $0) }
      guard !adresat.isEmpty else {
        promise.reject("ERR_SHIKUESI_BOSH", "Asnjë skedar për të hapur.")
        return
      }
      guard let vc = self.appContext?.utilities?.currentViewController() else {
        promise.reject("ERR_SHIKUESI_VC", "Muzika s'gjeti ku ta hapë.")
        return
      }
      let b = BurimiIShikuesit(adresat)
      b.kurMbyllet = { [weak self] in
        self?.burimi = nil
        self?.sendEvent("mbyllur")
      }
      self.burimi = b
      let ql = QLPreviewController()
      ql.dataSource = b
      ql.delegate = b
      ql.currentPreviewItemIndex = max(0, min(indeksi, adresat.count - 1))
      vc.present(ql, animated: true) {
        promise.resolve()
      }
    }.runOnQueue(.main)
  }
}
