package com.cubastv.tele;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Abre la versión para la tele (/tele) a pantalla completa, con sonido y sin que la pantalla se apague. */
public class Principal extends Activity {
  private static final String SITIO = "la-aldea-magica.cubas26.workers.dev";
  private static final String PAGINA = "https://" + SITIO + "/tele?app=1";
  private final Handler reloj = new Handler();
  private WebView web;
  private boolean fallo;
  private final Runnable otraVez = new Runnable() {
    @Override public void run() { if (web != null) web.loadUrl(PAGINA); }
  };

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    try { web = new WebView(this); } catch (RuntimeException e) {
      android.widget.TextView t = new android.widget.TextView(this);
      t.setText("Falta «Android System WebView» en este equipo. Instálalo o actualízalo desde Play Store y vuelve a abrir CUBAS TV.");
      t.setTextSize(24); t.setPadding(60, 60, 60, 60); setContentView(t); return;
    }
    web.setBackgroundColor(Color.rgb(5, 11, 30));
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setUseWideViewPort(true);
    s.setLoadWithOverviewMode(true);
    s.setUserAgentString(s.getUserAgentString() + " CubasTVApp/1");
    web.setWebChromeClient(new WebChromeClient());
    web.setWebViewClient(new WebViewClient() {
      /* Solo se navega dentro de CUBAS TV */
      @SuppressWarnings("deprecation")
      @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
        Uri u = Uri.parse(url);
        return !("https".equals(u.getScheme()) && SITIO.equals(u.getHost()));
      }
      @Override public void onPageStarted(WebView v, String url, Bitmap f) { if (url.startsWith("https://")) fallo = false; }
      /* Sin internet: aviso y nuevo intento cada 10 segundos */
      @SuppressWarnings("deprecation")
      @Override public void onReceivedError(WebView v, int codigo, String texto, String url) {
        if (fallo) return;
        fallo = true;
        v.loadDataWithBaseURL(null, "<!doctype html><meta charset='utf-8'><body style='margin:0;background:#050b1e;color:#fff;font:600 3vw sans-serif;text-align:center;padding-top:38vh'>Sin conexión a internet.<br>Volviendo a intentar…", "text/html", "utf-8", null);
        reloj.removeCallbacks(otraVez);
        reloj.postDelayed(otraVez, 10000);
      }
    });
    setContentView(web, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    web.requestFocus();
    web.loadUrl(PAGINA);
  }

  @Override public void onWindowFocusChanged(boolean si) {
    super.onWindowFocusChanged(si);
    if (si) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
  }

  /* Al salir se calla; al volver se recarga, para ponerse al día con el canal */
  @Override protected void onStop() {
    super.onStop();
    reloj.removeCallbacks(otraVez);
    if (web != null) web.loadUrl("about:blank");
  }
  @Override protected void onRestart() { super.onRestart(); if (web != null) web.loadUrl(PAGINA); }
  @Override public void onBackPressed() { finish(); }
  @Override protected void onDestroy() {
    reloj.removeCallbacks(otraVez);
    if (web != null) { WebView w = web; web = null; ((ViewGroup) w.getParent()).removeView(w); w.destroy(); }
    super.onDestroy();
  }
}
