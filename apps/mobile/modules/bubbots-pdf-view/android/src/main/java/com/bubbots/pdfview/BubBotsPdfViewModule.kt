package com.bubbots.pdfview

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** A PDF drawn with the system PdfRenderer; Android's WebView cannot show one. */
class BubBotsPdfViewModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("BubBotsPdfView")

    View(BubBotsPdfView::class) {
      Events("onLoadError")
      Prop("uri") { view: BubBotsPdfView, uri: String -> view.load(uri) }
      OnViewDestroys { view: BubBotsPdfView -> view.release() }
    }
  }
}
