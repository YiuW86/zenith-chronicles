package com.zenith.chronicles;

import android.app.Activity;
import android.content.Context;
import android.media.AudioAttributes;
import android.os.Vibrator;
import android.webkit.JavascriptInterface;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.net.Uri;
import java.io.InputStream;

/**
 * Zenith Chronicles as an Android app: a fullscreen WebView running the same game files,
 * bundled in the APK. The files are served from https://appassets.androidplatform.net/
 * (a reserved local host) so they load like a normal web page, offline.
 * Touch controls are drawn by the game (js/touch.js); TV remotes and gamepads work too.
 * The WebView has no working navigator.vibrate, so the page vibrates through window.ZCAndroid.vibrate(ms).
 */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_FULLSCREEN);
        web = new WebView(this);
        web.setBackgroundColor(0xff000000);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setSupportZoom(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(), "ZCAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (!HOST.equals(u.getHost())) return null;   // PeerJS and other network requests go out normally
                String path = u.getPath();
                if (path == null || path.equals("/")) path = "/index.html";
                try {
                    if (path.endsWith(".mp3")) return audio(path, req.getRequestHeaders().get("Range"));
                    InputStream in = getAssets().open("www" + path);
                    return new WebResourceResponse(mime(path), mime(path).startsWith("text") || path.endsWith(".js") || path.endsWith(".json") ? "utf-8" : null, in);
                } catch (Exception e) {
                    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new java.util.HashMap<String, String>(), null);
                }
            }
            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return !HOST.equals(Uri.parse(url).getHost());   // stay inside the game
            }
        });
        setContentView(web);
        hideSystemUi();
        if (state != null) web.restoreState(state);
        else web.loadUrl("https://" + HOST + "/index.html?app=1");
    }

    // the game's hit / hurt buzz; as game vibration (usage GAME), so the system's media-vibration setting applies
    private class Bridge {
        private final Vibrator vib = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
        private final AudioAttributes attrs = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).build();
        @JavascriptInterface
        @SuppressWarnings("deprecation")
        public void vibrate(int ms) {
            if (vib == null || !vib.hasVibrator() || ms <= 0) return;
            try { vib.vibrate(Math.min(ms, 1000), attrs); } catch (Exception e) { }
        }
    }

    // music: answered with byte ranges, so the player can seek (the boss track jumps to its ending)
    private WebResourceResponse audio(String path, String range) throws java.io.IOException {
        InputStream in = getAssets().open("www" + path);
        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
        byte[] buf = new byte[65536]; int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        in.close();
        byte[] all = out.toByteArray();
        int total = all.length, start = 0, end = total - 1, code = 200;
        if (range != null && range.startsWith("bytes=")) {
            String[] r = range.substring(6).split("-", -1);
            try {
                if (r[0].length() > 0) start = Integer.parseInt(r[0].trim());
                if (r.length > 1 && r[1].trim().length() > 0) end = Math.min(total - 1, Integer.parseInt(r[1].trim()));
                code = 206;
            } catch (NumberFormatException e) { start = 0; end = total - 1; }
        }
        if (start > end) { start = 0; end = total - 1; code = 200; }
        java.util.Map<String, String> h = new java.util.HashMap<String, String>();
        h.put("Accept-Ranges", "bytes");
        h.put("Content-Length", String.valueOf(end - start + 1));
        if (code == 206) h.put("Content-Range", "bytes " + start + "-" + end + "/" + total);
        return new WebResourceResponse("audio/mpeg", null, code, code == 206 ? "Partial Content" : "OK", h,
                new java.io.ByteArrayInputStream(all, start, end - start + 1));
    }

    private static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".json") || p.endsWith(".webmanifest")) return "application/json";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".svg")) return "image/svg+xml";
        return "application/octet-stream";
    }

    @SuppressWarnings("deprecation")
    private void hideSystemUi() {
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) hideSystemUi();
    }

    // Back = the game's Menu button (opens / closes the character screen) instead of quitting
    @Override
    public boolean onKeyDown(int code, KeyEvent e) {
        if (code == KeyEvent.KEYCODE_BACK) {
            web.evaluateJavascript("window.zcBack && window.zcBack()", null);
            return true;
        }
        return super.onKeyDown(code, e);
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); hideSystemUi(); }
    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
