package com.kuroshelf.reader;

import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import com.getcapacitor.*;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.*;
import java.util.*;

@CapacitorPlugin(name = "KuroShelfStorage")
public class KuroShelfStoragePlugin extends Plugin {
  private static final int PICKER = 7419;

  @PluginMethod
  public void pickFiles(PluginCall call) {
    Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
    intent.addCategory(Intent.CATEGORY_OPENABLE);
    intent.setType("*/*");
    intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/zip", "application/x-cbz", "application/pdf", "application/epub+zip", "application/x-rar-compressed", "application/vnd.rar", "application/x-7z-compressed", "application/x-tar", "application/octet-stream"});
    intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
    intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
    startActivityForResult(call, intent, "pickerResult");
  }

  @ActivityCallback
  private void pickerResult(PluginCall call, ActivityResult result) {
    if (call == null) return;
    Intent data = result.getData();
    if (data == null) { call.resolve(new JSObject().put("files", new JSArray())); return; }
    ArrayList<Uri> uris = new ArrayList<>();
    if (data.getClipData() != null) {
      for (int i = 0; i < data.getClipData().getItemCount(); i++) uris.add(data.getClipData().getItemAt(i).getUri());
    } else if (data.getData() != null) uris.add(data.getData());
    JSArray files = new JSArray();
    for (Uri uri : uris) {
      try {
        getContext().getContentResolver().takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
      } catch (Exception ignored) { }
      String name = "manga.cbz"; long size = 0; String mime = getContext().getContentResolver().getType(uri);
      try (Cursor c = getContext().getContentResolver().query(uri, null, null, null, null)) {
        if (c != null && c.moveToFirst()) {
          int ni = c.getColumnIndex(OpenableColumns.DISPLAY_NAME); int si = c.getColumnIndex(OpenableColumns.SIZE);
          if (ni >= 0) name = c.getString(ni); if (si >= 0 && !c.isNull(si)) size = c.getLong(si);
        }
      } catch (Exception ignored) { }
      String lower = name.toLowerCase(Locale.ROOT);
      if (!(lower.endsWith(".cbz") || lower.endsWith(".zip") || lower.endsWith(".cbr") || lower.endsWith(".rar") || lower.endsWith(".cb7") || lower.endsWith(".7z") || lower.endsWith(".cbt") || lower.endsWith(".tar") || lower.endsWith(".pdf") || lower.endsWith(".epub"))) continue;
      JSObject item = new JSObject(); item.put("uri", uri.toString()); item.put("name", name); item.put("size", size); item.put("mimeType", mime == null ? "" : mime); item.put("provider", uri.getAuthority() == null ? "document" : uri.getAuthority()); files.put(item);
    }
    call.resolve(new JSObject().put("files", files));
  }

  private File cacheDir() { File d = new File(getContext().getCacheDir(), "kuroshelf-cache"); d.mkdirs(); return d; }
  private File offlineDir() { File d = new File(getContext().getFilesDir(), "kuroshelf-offline"); d.mkdirs(); return d; }
  private String safe(String s) { return s == null ? "book" : s.replaceAll("[^a-zA-Z0-9_-]", "_"); }

  private File copyUri(String raw, File dest) throws Exception {
    Uri uri = Uri.parse(raw);
    try (InputStream in = getContext().getContentResolver().openInputStream(uri); OutputStream out = new FileOutputStream(dest)) {
      if (in == null) throw new FileNotFoundException("Provider returned no file stream");
      byte[] buf = new byte[128 * 1024]; int n; while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
    }
    return dest;
  }

  @PluginMethod
  public void stageFile(PluginCall call) {
    String key = safe(call.getString("cacheKey")); String uri = call.getString("uri");
    if (uri == null) { call.reject("Missing source URI"); return; }
    try {
      String bookId = safe(call.getString("bookId"));
      File offline = null; File[] pinned = offlineDir().listFiles();
      if (pinned != null) for (File candidate : pinned) if (candidate.getName().startsWith(bookId + ".")) { offline = candidate; break; }
      // Prefer an explicitly pinned offline copy; otherwise stage only while the reader is open.
      File target = offline != null ? offline : new File(cacheDir(), key + ".archive");
      if (!target.exists()) copyUri(uri, target);
      Long requestedLimit = call.getLong("cacheLimitBytes");
      long limit = requestedLimit == null ? 512L * 1024L * 1024L : requestedLimit;
      trimCache(target, Math.max(64L * 1024L * 1024L, limit));
      call.resolve(new JSObject().put("path", target.getAbsolutePath()).put("bytes", target.length()).put("offline", offline != null));
    } catch (Exception e) { call.reject("Unable to read source: " + e.getMessage(), e); }
  }

  private void trimCache(File keep, long limit) {
    File[] files = cacheDir().listFiles(); if (files == null) return;
    long total = total(cacheDir());
    Arrays.sort(files, Comparator.comparingLong(File::lastModified));
    for (File f : files) { if (total <= limit) break; if (f.equals(keep)) continue; long size = f.length(); if (f.delete()) total -= size; }
  }

  @PluginMethod
  public void deleteCache(PluginCall call) {
    File f = new File(cacheDir(), safe(call.getString("cacheKey")) + ".archive");
    if (f.exists()) f.delete(); call.resolve();
  }
  @PluginMethod
  public void clearCache(PluginCall call) {
    File[] files = cacheDir().listFiles(); if (files != null) for (File f : files) f.delete(); call.resolve();
  }
  @PluginMethod
  public void pinFile(PluginCall call) {
    try {
      String id = safe(call.getString("bookId")); String uri = call.getString("uri");
      String name = call.getString("filename", "book.cbz"); String ext = name.contains(".") ? name.substring(name.lastIndexOf('.')) : ".archive";
      File dest = new File(offlineDir(), id + ext); copyUri(uri, dest);
      call.resolve(new JSObject().put("bytes", dest.length()));
    } catch (Exception e) { call.reject("Offline download failed: " + e.getMessage(), e); }
  }
  @PluginMethod
  public void unpinFile(PluginCall call) {
    String prefix = safe(call.getString("bookId")); File[] files = offlineDir().listFiles();
    if (files != null) for (File f : files) if (f.getName().startsWith(prefix)) f.delete(); call.resolve();
  }
  @PluginMethod
  public void storageStats(PluginCall call) {
    call.resolve(new JSObject().put("cacheBytes", total(cacheDir())).put("offlineBytes", total(offlineDir())));
  }
  private long total(File dir) { long n = 0; File[] fs = dir.listFiles(); if (fs != null) for (File f : fs) n += f.isFile() ? f.length() : total(f); return n; }
}
