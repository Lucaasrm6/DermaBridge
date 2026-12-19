package app.dermabridge.mobile;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.net.Uri;
import android.content.*;
import android.content.pm.PackageManager;
import android.print.PrintManager;
import android.view.WindowInsets;
import android.Manifest;
import java.io.*;
public class MainActivity extends Activity {
 private static final String HOST="appassets.androidplatform.net";
 private WebView web;
 private PermissionRequest pending;
 private ValueCallback<Uri[]> selection;
 private boolean trusted(Uri u){return "https".equals(u.getScheme())&&HOST.equals(u.getHost())&&u.getPort()==-1;}
 private WebResourceResponse missing(){return new WebResourceResponse("text/plain","UTF-8",404,"Missing",null,new ByteArrayInputStream(new byte[0]));}
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  web=new WebView(this);setContentView(web);
  web.setOnApplyWindowInsetsListener((v,insets)->{v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets;});
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMediaPlaybackRequiresUserGesture(false);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return !trusted(r.getUrl());}
   @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    Uri u=r.getUrl(); if(!r.isForMainFrame() && "https".equals(u.getScheme()) && "zrhuallwkmmzzomzcelg.supabase.co".equals(u.getHost()) && u.getPort()==-1 && (u.getPath().startsWith("/auth/v1/") || u.getPath().startsWith("/rest/v1/")))return null; if(!trusted(u))return missing();
    String p=u.getPath();if(p==null||p.contains(".."))return missing();
    String file=p.equals("/")?"index.html":p.substring(1);
    String type=MimeTypeMap.getSingleton().getMimeTypeFromExtension(MimeTypeMap.getFileExtensionFromUrl(file));
    if(file.endsWith(".wasm"))type="application/wasm";
    if(file.endsWith(".js"))type="application/javascript";
    if(file.endsWith(".woff2"))type="font/woff2";
    try{return new WebResourceResponse(type==null?"application/octet-stream":type,null,getAssets().open(file));}catch(Exception ex){return missing();}
   }
   @Override public void onPageFinished(WebView v,String url){v.evaluateJavascript("window.print=()=>NativePrint.print()",null);}
  });
  web.addJavascriptInterface(new Object(){@JavascriptInterface public void print(){runOnUiThread(()->((PrintManager)getSystemService(PRINT_SERVICE)).print("DermaBridge",web.createPrintDocumentAdapter("DermaBridge"),null));}},"NativePrint");
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onJsConfirm(WebView v,String url,String msg,JsResult result){new android.app.AlertDialog.Builder(MainActivity.this).setMessage(msg).setPositiveButton("Confirmar",(d,i)->result.confirm()).setNegativeButton("Cancelar",(d,i)->result.cancel()).setOnCancelListener(d->result.cancel()).show();return true;}
   @Override public void onPermissionRequest(PermissionRequest r){
    if(!trusted(r.getOrigin())||!java.util.Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)){r.deny();return;}
    if(checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED)r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
    else{pending=r;requestPermissions(new String[]{Manifest.permission.CAMERA},42);}
   }
   @Override public void onPermissionRequestCanceled(PermissionRequest r){if(pending==r)pending=null;}
   @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
    if(selection!=null)selection.onReceiveValue(null);selection=cb;
    Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
    try{startActivityForResult(intent,7);}catch(Exception ex){selection=null;cb.onReceiveValue(null);}return true;
   }
  });
  web.loadUrl("https://"+HOST+"/");
 }
 @Override public void onRequestPermissionsResult(int id,String[] perms,int[] results){
  super.onRequestPermissionsResult(id,perms,results);
  if(id==42&&pending!=null){if(results.length>0&&results[0]==0)pending.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});else pending.deny();pending=null;}
 }
 @Override protected void onActivityResult(int id,int result,Intent data){
  super.onActivityResult(id,result,data);
  if(id==7&&selection!=null){Uri u=data==null?null:data.getData();selection.onReceiveValue(result==RESULT_OK&&u!=null&&"content".equals(u.getScheme())?new Uri[]{u}:null);selection=null;}
 }
 @Override public void onBackPressed(){
  web.evaluateJavascript("window.dispatchEvent(new Event('derma-back',{cancelable:true}))", result -> {
   if(!"false".equals(result))super.onBackPressed();
  });
 }
 @Override protected void onPause(){web.onPause();super.onPause();}
 @Override protected void onResume(){super.onResume();web.onResume();}
 @Override protected void onDestroy(){web.destroy();super.onDestroy();}
}
