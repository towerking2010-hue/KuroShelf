package com.kuroshelf.reader;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    registerPlugin(KuroShelfStoragePlugin.class);
    super.onCreate(savedInstanceState);
  }
}
