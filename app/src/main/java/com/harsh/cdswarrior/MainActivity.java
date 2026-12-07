package com.harsh.cdswarrior;

import android.app.Activity;
import android.os.Bundle;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.content.SharedPreferences;
import android.view.Gravity;
import android.view.View;
import android.widget.*;
import android.text.InputType;

public class MainActivity extends Activity {
    private final int BG = Color.rgb(12, 12, 14);
    private final int PANEL = Color.rgb(27, 27, 31);
    private final int GOLD = Color.rgb(232, 190, 92);
    private final int WHITE = Color.rgb(245, 245, 245);
    private final int MUTED = Color.rgb(165, 165, 170);
    private SharedPreferences prefs;
    private LinearLayout root;

    @Override public void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("cdswarrior", MODE_PRIVATE);
        ScrollView scroll = new ScrollView(this);
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(20), dp(28), dp(20), dp(32));
        root.setBackgroundColor(BG);
        scroll.setBackgroundColor(BG);
        scroll.addView(root);
        setContentView(scroll);

        TextView brand = text("CDS WARRIOR", 13, GOLD, true);
        brand.setLetterSpacing(0.18f);
        root.addView(brand);
        root.addView(text("Your preparation. Your mission.", 25, WHITE, true));
        root.addView(text("Offline preparation tracker • 2027", 13, MUTED, false));
        space(20);

        cardTitle("DAILY PROGRESS");
        LinearLayout stats = new LinearLayout(this);
        stats.setOrientation(LinearLayout.HORIZONTAL);
        stats.addView(statBox("Study hours", prefs.getString("hours", "0"), "hours"));
        stats.addView(statBox("Mock score", prefs.getString("score", "—"), "latest"));
        root.addView(stats);
        space(14);

        cardTitle("TODAY'S CHECKLIST");
        String[] tasks = {"English practice", "General Knowledge / Current Affairs",
                "Mathematics practice", "Revise yesterday's topics", "Solve CDS PYQs"};
        for (int i = 0; i < tasks.length; i++) {
            final int index = i;
            CheckBox cb = new CheckBox(this);
            cb.setText(tasks[i]);
            cb.setTextColor(WHITE);
            cb.setTextSize(15);
            cb.setButtonTintList(android.content.res.ColorStateList.valueOf(GOLD));
            cb.setPadding(dp(4), dp(7), dp(4), dp(7));
            cb.setChecked(prefs.getBoolean("task" + i, false));
            cb.setOnCheckedChangeListener((button, checked) ->
                    prefs.edit().putBoolean("task" + index, checked).apply());
            addCardRow(cb);
        }
        space(14);

        cardTitle("RECORD YOUR STUDY");
        EditText hours = field("Study hours today (e.g. 4.5)", InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        hours.setText(prefs.getString("hours", ""));
        EditText score = field("Latest mock / PYQ score", InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_SIGNED);
        score.setText(prefs.getString("score", ""));
        root.addView(hours);
        space(8);
        root.addView(score);
        space(10);
        Button save = new Button(this);
        save.setText("SAVE TODAY'S PROGRESS");
        save.setTextColor(Color.BLACK);
        save.setTextSize(13);
        save.setTypeface(null, Typeface.BOLD);
        save.setBackground(tint(GOLD, 12));
        save.setOnClickListener(v -> {
            prefs.edit().putString("hours", hours.getText().toString().trim())
                    .putString("score", score.getText().toString().trim()).apply();
            Toast.makeText(this, "Progress saved on this phone", Toast.LENGTH_SHORT).show();
            refreshStats();
        });
        root.addView(save, new LinearLayout.LayoutParams(-1, dp(52)));
        space(14);

        cardTitle("SYLLABUS TRACKER");
        String[] syllabus = {"English", "General Knowledge", "Elementary Mathematics"};
        for (int i = 0; i < syllabus.length; i++) {
            final int index = i;
            CheckBox cb = new CheckBox(this);
            cb.setText(syllabus[i] + " — completed");
            cb.setTextColor(WHITE);
            cb.setTextSize(14);
            cb.setButtonTintList(android.content.res.ColorStateList.valueOf(GOLD));
            cb.setPadding(dp(4), dp(7), dp(4), dp(7));
            cb.setChecked(prefs.getBoolean("syllabus" + i, false));
            cb.setOnCheckedChangeListener((button, checked) ->
                    prefs.edit().putBoolean("syllabus" + index, checked).apply());
            addCardRow(cb);
        }
        space(16);
        TextView note = text("Your data stays offline on this device. Keep practising consistently.", 12, MUTED, false);
        note.setGravity(Gravity.CENTER);
        root.addView(note);
    }

    private void refreshStats() {
        // Update the two summary values after saving.
        if (root.getChildCount() > 5) {
            LinearLayout row = (LinearLayout) root.getChildAt(5);
            row.removeAllViews();
            row.addView(statBox("Study hours", prefs.getString("hours", "0"), "hours"));
            row.addView(statBox("Mock score", prefs.getString("score", "—"), "latest"));
        }
    }
    private TextView text(String s, int size, int color, boolean bold) {
        TextView t = new TextView(this); t.setText(s); t.setTextSize(size); t.setTextColor(color);
        if (bold) t.setTypeface(null, Typeface.BOLD);
        t.setPadding(0, dp(3), 0, dp(3)); return t;
    }
    private void cardTitle(String s) {
        TextView t = text(s, 12, GOLD, true); t.setLetterSpacing(0.12f);
        t.setPadding(0, dp(8), 0, dp(8)); root.addView(t);
    }
    private LinearLayout statBox(String title, String value, String suffix) {
        LinearLayout box = new LinearLayout(this); box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(14), dp(14), dp(14), dp(14)); box.setBackground(tint(PANEL, 14));
        TextView a = text(title, 12, MUTED, false);
        TextView b = text(value + (value.equals("—") ? "" : " " + suffix), 20, WHITE, true);
        box.addView(a); box.addView(b);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
        lp.setMargins(0, 0, dp(8), 0); box.setLayoutParams(lp); return box;
    }
    private EditText field(String hint, int type) {
        EditText e = new EditText(this); e.setSingleLine(true); e.setHint(hint);
        e.setHintTextColor(MUTED); e.setTextColor(WHITE); e.setInputType(type);
        e.setPadding(dp(14), dp(10), dp(14), dp(10)); e.setBackground(tint(PANEL, 10));
        return e;
    }
    private void addCardRow(View v) {
        LinearLayout wrap = new LinearLayout(this); wrap.setPadding(dp(10), dp(2), dp(10), dp(2));
        wrap.setBackground(tint(PANEL, 10)); wrap.addView(v);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.setMargins(0, 0, 0, dp(7)); root.addView(wrap, lp);
    }
    private GradientDrawable tint(int color, int radius) {
        GradientDrawable d = new GradientDrawable(); d.setColor(color); d.setCornerRadius(dp(radius)); return d;
    }
    private void space(int h) { View v = new View(this); root.addView(v, new LinearLayout.LayoutParams(1, dp(h))); }
    private int dp(int n) { return (int)(n * getResources().getDisplayMetrics().density + 0.5f); }
}
