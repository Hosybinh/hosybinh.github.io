// ============================================================
// Locket Remote Config Rewrite - Locket God Edition (v3)
// Endpoint: firebaseremoteconfig.googleapis.com (+ hỗ trợ RevenueCat & gỡ ETag request)
// Dùng cho: Loon / Quantumult X / Surge / Shadowrocket
// Locket Gold private
// ============================================================

(function () {
    "use strict";

    var reqUrl = (typeof $request !== "undefined" && $request && $request.url) ? $request.url : "";
    var reqHeaders = (typeof $request !== "undefined" && $request && $request.headers) ? Object.assign({}, $request.headers) : {};

    // ============================================================
    // 0. PHA REQUEST: Gỡ header ETag / If-None-Match để ép Firebase trả 200 (tránh 304/NO_CHANGE)
    // ============================================================
    if (typeof $response === "undefined") {
        var conditionalHeaders = [
            "if-none-match",
            "if-modified-since",
            "x-revenuecat-etag",
            "x-goog-if-none-match"
        ];
        for (var h in reqHeaders) {
            if (Object.prototype.hasOwnProperty.call(reqHeaders, h)) {
                if (conditionalHeaders.indexOf(h.toLowerCase()) !== -1) {
                    delete reqHeaders[h];
                }
            }
        }
        return $done({ headers: reqHeaders });
    }

    // ============================================================
    // 0b. PHA RESPONSE - REVENUECAT (nếu module route cả RevenueCat qua script này)
    // ============================================================
    var rawBody = "";
    try {
        rawBody = ($response && typeof $response.body === "string") ? $response.body : "";
    } catch (e) {
        return $done({});
    }

    if (reqUrl.indexOf("api.revenuecat.com") !== -1 || reqUrl.indexOf("api.rc-backup.com") !== -1) {
        try {
            var rc = rawBody ? JSON.parse(rawBody) : {};
            rc.subscriber = rc.subscriber || {};
            rc.subscriber.entitlements = rc.subscriber.entitlements || {};
            rc.subscriber.subscriptions = rc.subscriber.subscriptions || {};
            var EXPIRES_AT = "2099-12-31T23:59:59Z";
            var PURCHASED_AT = "2024-01-01T00:00:00Z";
            rc.subscriber.entitlements.Gold = {
                expires_date: EXPIRES_AT,
                product_identifier: "locket_1600_1y",
                purchase_date: PURCHASED_AT
            };
            rc.subscriber.subscriptions.locket_1600_1y = {
                auto_resume_date: null,
                billing_issues_detected_at: null,
                expires_date: EXPIRES_AT,
                is_sandbox: false,
                original_purchase_date: PURCHASED_AT,
                ownership_type: "PURCHASED",
                period_type: "normal",
                purchase_date: PURCHASED_AT,
                refunded_at: null,
                store: "app_store",
                unsubscribe_detected_at: null
            };
            return $done({
                status: 200,
                headers: { "Content-Type": "application/json; charset=utf-8" },
                body: JSON.stringify(rc)
            });
        } catch (e) {
            return $done({});
        }
    }

    // ============================================================
    // PHA RESPONSE - FIREBASE REMOTE CONFIG
    // ============================================================
    var obj = {};
    try {
        obj = rawBody ? JSON.parse(rawBody) : {};
    } catch (e) {
        obj = {};
    }

    // Helper: gộp JSON vào entry sẵn có của server để không làm mất key mới từ Locket
    function mergeJsonEntry(entries, key, patch) {
        var current = {};
        if (typeof entries[key] === "string" && entries[key]) {
            try {
                var parsed = JSON.parse(entries[key]);
                if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
                    current = parsed;
                }
            } catch (e) {
                current = {};
            }
        }
        entries[key] = JSON.stringify(Object.assign(current, patch));
    }

    obj.Attention = "Chào mừng bạn đến với Locket Gold!";
    obj.state = "UPDATE";
    obj.templateVersion = String(Date.now());
    obj.entries = obj.entries || {};

    // ============================================================
    // 1. CẤU HÌNH GOLD, FEATURE GATES & PAYWALL (ĐẦY ĐỦ TỪ LOCKET-SHADOW)
    // ============================================================
    mergeJsonEntry(obj.entries, "feature_gates", {
        app_icon_picker: "enabled",
        camera_roll: "enabled",
        camera_roll_video: "enabled",
        camera_roll_video_30s: "enabled",
        camera_roll_video_upload: "enabled",
        camera_roll_video_upload_30s: "enabled",
        camera_roll_longer_video: "enabled",
        camera_roll_longer_video_30s: "enabled",
        camera_theme: "enabled",
        cameraTheme: "enabled",
        gold_camera_themes: "enabled",
        locket_views: "enabled",
        long_captions: "enabled",
        longer_video: "enabled",
        longer_video_30s: "enabled",
        extended_video_30s: "enabled",
        profile_badge: "enabled",
        profileBadge: "enabled",
        gold_badge: "enabled",
        goldBadge: "enabled",
        remove_ads: "enabled",
        unlimited_friends: "enabled",
        priority_support: "enabled",
        streak_recovery: "enabled",
        video: "enabled",
        video_upload: "enabled",
        custom_widget_frames: "enabled",
        widget_frame: "enabled",
        widget_frame_event: "enabled",
        camera_filter_sheet: "enabled",
        camera_filter_selection: "enabled",
        filter_selection: "enabled",
        camera_filter: "enabled",
        camera_filters: "enabled",
        filter: "enabled",
        filters: "enabled",
        camera_filters_enabled: "enabled",
        filter_studio: "enabled",
        camera_filter_button: "enabled",
        filter_button: "enabled",
        ai_filter: "enabled",
        ai_filters: "enabled",
        camera_styles: "enabled",
        cameraStyles: "enabled",
        camera_styles_enabled: "enabled",
        camera_viewfinder_controls: "enabled",
        cameraViewfinderControls: "enabled",
        custom_filters: "enabled",
        create_filter: "disabled"
    });

    // Bắt buộc mở khóa các gate camera theme, theme retro & viewfinder controls (đếm ngược, tiêu cự)
    obj.entries.feature_gates_override = JSON.stringify({
        camera_styles: true,
        cameraStyles: true,
        camera_viewfinder_controls: true,
        cameraViewfinderControls: true,
        camera_theme: true,
        cameraTheme: true,
        gold_camera_themes: true
    });

    // Tắt toàn bộ upsell (để false giống locket-shadow, tránh bị khóa paywall)
    obj.entries.upsell_features = JSON.stringify({
        app_icon_picker: false,
        camera_roll: false,
        camera_theme: false,
        camera_styles: false,
        locket_views: false,
        remove_ads: false,
        custom_widget_frames: false,
        longer_video: false,
        unlimited_friends: false,
        widget_frame: false
    });

    Object.assign(obj.entries, {
        paywall_presentation_config: JSON.stringify({
            uid: "paywall_testflight",
            onboarding: false,
            after_sent_moment: false,
            on_foreground: false,
            interval: 2592000,
            profile_banner: true
        }),
        feature_discovery_popup_config: JSON.stringify({
            tag: "LOCKET GOLD",
            tag_gradient: true,
            tag_style: "gold_gradient",
            title: "Lên Locket Gold rồi đó 😎",
            feature_set: [
                {
                    title: "Lên Gold rồi đấy ✨",
                    body: "Locket của bạn đã là Locket Gold! 💛",
                    imageURL: "https://i.ibb.co/Jwv4RxwB/IMG-1766.png"
                }
            ],
            primary_button_title: "Xong",
            campaign: "locket_gold_welcome_v3",
            start_at: "2020-01-01T00:00:00",
            end_at: "2099-12-31T23:59:59",
            use_local_time_zone: true
        }),
        android_subscribe_gold_button_enabled: "false",
        profile_badge_visible: "true",
        lunar_new_year_app_icon_enabled: "true",
        year_of_the_horse_icon_enabled: "true",
        cache_ttl_seconds: "0",
        client_cache_ttl_sec: "0",
        country_code: "US",
        region_code: "US",
        is_us_user: "true",
        gold_subscription_override: "true",
        test_flight_purchase_override_enabled: "true",
        beta_features_enabled: "true",
        debug_section_in_profile_menu: "true",
        flag_20: "1660639567"
    });

    // ============================================================
    // 2. CHẶN QUẢNG CÁO & TẮT TRACKING (SENTRY)
    // ============================================================
    Object.assign(obj.entries, {
        history_ads_mode: "off",
        history_ads_prefetch_count: "0",
        history_ads_prefetch_immediate: "false",
        history_ads_prefetch_reroute: "false",
        history_ads_dynamic_insertion: "false",
        history_ads_refresh_prefetch_on_foreground: "false",
        history_ads_floor_price: "0",
        history_ads_floor_price_att: "0",
        history_ad_log_displayed_on_background: "false",
        history_ads_debug_menu: "false",
        sentry_sample_rate: "0",
        sentry_network_tracing: "false",
        sentry_performance_tracking: "false",
        sentry_trace_sample_rate: "0",
        sentry_profiles_sample_rate: "0"
    });

    // ============================================================
    // 3. CAMERA, THEME MÁY ẢNH RETRO, ĐẾM NGƯỢC, TIÊU CỰ, VIDEO & FILTERS
    // ============================================================
    // Gộp vào entries.camera sẵn có của server (KHÔNG ghi đè xóa mất key mới của app)
    mergeJsonEntry(obj.entries, "camera", {
        gold_max_duration: 45.0,
        goldMaxDuration: 45.0,
        max_duration: 45.0,
        maxDuration: 45.0,
        ultra_wide: true,
        ultraWide: true,
        volume_button: true,
        volumeButton: true,
        flash_button: true,
        telephoto: true,
        srgb: true,
        lanczos: true,
        quality_mbps: 0.9,
        qualityMbps: 0.9
    });

    mergeJsonEntry(obj.entries, "camera_roll", {
        gold_max_duration: 45.0,
        goldMaxDuration: 45.0,
        video_max_duration: 45.0,
        videoMaxDuration: 45.0,
        max_duration: 45.0,
        maxDuration: 45.0,
        trim_max_duration: 45.0,
        trimMaxDuration: 45.0,
        camera_roll_max_duration: 45.0,
        quality_mbps: 0.9,
        qualityMbps: 0.9,
        flash_button: true
    });

    mergeJsonEntry(obj.entries, "live_photos", {
        capture: true,
        viewing: true,
        catch_up: true,
        widget_looping_mode: "never"
    });

    var sheetFilters = [
        { title: { en: "Goofy" }, filter_ids: ["okay_wig", "influencer", "looks_maxxing", "toothless", "bye_brows"], filterIds: ["okay_wig", "influencer", "looks_maxxing", "toothless", "bye_brows"] },
        { title: { en: "Looks" }, filter_ids: ["bowling_ball", "blonde_bleached", "beard", "bob_cut", "buns", "tatted", "mohawk", "braces", "bye_brows"], filterIds: ["bowling_ball", "blonde_bleached", "beard", "bob_cut", "buns", "tatted", "mohawk", "braces", "bye_brows"] },
        { title: { en: "Celebrate" }, filter_ids: ["slimed", "princess", "disco_lights", "cash_money", "happy_birthday"], filterIds: ["slimed", "princess", "disco_lights", "cash_money", "happy_birthday"] },
        { title: { en: "Cute" }, filter_ids: ["cutesy", "sticker_face", "flower_crown", "love_bug"], filterIds: ["cutesy", "sticker_face", "flower_crown", "love_bug"] },
        { title: { en: "Costumes" }, filter_ids: ["wedding", "cowboy_cowgirl", "giraffe", "clown"], filterIds: ["wedding", "cowboy_cowgirl", "giraffe", "clown"] },
        { title: { en: "Holidays" }, filter_ids: ["easter_bunney_cutout", "easter_chick_cutout", "bearded", "leprechaun", "lucky_face", "sweet_hearts", "elf_cutout", "santa_cutout", "frosty"], filterIds: ["easter_bunney_cutout", "easter_chick_cutout", "bearded", "leprechaun", "lucky_face", "sweet_hearts", "elf_cutout", "santa_cutout", "frosty"] }
    ];

    var pickerFilters = [
        "okay_wig", "influencer", "looks_maxxing", "toothless", "bye_brows",
        "bowling_ball", "blonde_bleached", "beard", "bob_cut", "buns",
        "tatted", "mohawk", "braces", "slimed", "princess",
        "disco_lights", "cash_money", "happy_birthday", "cutesy", "sticker_face",
        "flower_crown", "love_bug", "wedding", "cowboy_cowgirl", "giraffe",
        "clown", "easter_bunney_cutout", "easter_chick_cutout", "bearded", "leprechaun",
        "lucky_face", "sweet_hearts", "elf_cutout", "santa_cutout", "frosty"
    ];

    Object.assign(obj.entries, {
        // --- Camera Theme & Theme máy ảnh Retro (đồng bộ từ locket-shadow) ---
        camera_styles_enabled: "true",
        camera_styles_premium: "false",
        camera_style_entry: "true",
        camera_style_library: "true",
        camera_style_gold_badge: "true",
        camera_style_lofi: "true",
        camera_style_cybershot_w80: "true",
        camera_style_digicam: "true",
        camera_style_fisheye: "true",
        camera_style_funsaver: "true",
        camera_style_instax_mini_12: "true",
        camera_style_laptop: "true",
        camera_style_leica_m6: "true",
        camera_style_polaroid_600: "true",
        camera_style_quicksnap: "true",
        camera_style_ricoh_gr_iii: "true",
        camera_style_super_8: "true",
        camera_style_vhs: "true",
        camera_style_tooltip_shown: "true",
        camera_style_tooltip_tapped: "true",
        camera_style_upsell: "false",
        camera_theme_upsell: "false",
        gold_camera_themes: "true",
        gold_camera_themes_profile_menu: "true",
        opened_camera_theme_sheet: "true",
        attempted_premium_camera_style_capture: "true",

        // --- Viewfinder Controls: Đếm ngược, Thay đổi tiêu cự & nút chụp âm lượng ---
        camera_viewfinder_controls: "true",
        camera_viewfinder_shop_button_hidden: "false",
        camera_volume_button_enabled: "true",

        // --- Cờ bật Camera Filters ---
        camera_filters_enabled: "true",
        camera_filter_enabled: "true",
        filter_studio_enabled: "true",
        camera_filter_button_enabled: "true",
        ai_filters_enabled: "true",
        ai_filter_enabled: "true",
        generative_ai_enabled: "true",
        camera_filter_gold_only: "false",
        camera_filters_gold_only: "false",
        requires_gold_for_filters: "false",
        requires_gold_for_camera_filters: "false",
        camera_filter_storage_bucket: "gs://locket-filters",
        camera_filter_config: JSON.stringify({
            enabled: true,
            allows_custom_filters: true,
            allowsCustomFilters: true,
            show_filter_button: true,
            showFilterButton: true,
            sheet_enabled: true,
            sheetEnabled: true,
            open_sheet_immediately: false,
            sheet_filters: sheetFilters,
            sheetFilters: sheetFilters,
            filter_groups: sheetFilters,
            filterGroups: sheetFilters,
            picker_filters: pickerFilters,
            pickerFilters: pickerFilters
        }),

        // --- Video & Upload ---
        camera_roll_preview_enabled: "true",
        camera_roll_video_enabled: "true",
        camera_roll_video_upload_enabled: "true",
        internal_camera_roll_video_upload_enabled: "true",
        longer_camera_roll_videos_enabled: "true",
        camera_roll_video_max_duration: "45.0",
        camera_roll_max_duration: "45.0",
        camera_roll_duration: "45.0",
        max_video_duration: "45.0",
        video_max_duration: "45.0",
        video_max_size_bytes: "104857600",
        video_bitrate_bytes: "8000000",
        video_quality: "high",
        video_trim_max_duration: "45.0",
        trim_max_duration: "45.0",
        gold_max_duration: "45.0",
        goldMaxDuration: "45.0",
        video_quality_mbps: "0.9",
        video_sound_enabled: "true",
        microphone_enabled: "true",
        camera_microphone_enabled: "true",
        audio_session_deactivation_enabled: "true",
        zoom_enabled: "true",
        upload_main: "false",
        upload_main_image_quality: "1.0",
        upload_main_image_size: "1440",
        upload_thumbnail_image_quality: "1.0",
        upload_thumbnail_image_size: "1020"
    });

    // ============================================================
    // 4. BẠN BÈ, GIỚI HẠN & ĐỀ XUẤT KẾT BẠN
    // ============================================================
    Object.assign(obj.entries, {
        max_friends_count: "999999",
        friend_limit_mode: "0",
        soft_friend_limit_threshold_count: "999999",
        show_friend_limit_on_cam: "false",
        signup_max_friends_count: "999999",
        celebrity_inbox_limit: "999999",
        friend_limit_geo_override: JSON.stringify({ experiments: {}, area_code_overrides: {} }),
        friends_sheet_locket_count_config: JSON.stringify({
            items: [
                { threshold: 0, icon_name: "heart" },
                { threshold: 1, icon_name: "heart.fill" },
                { threshold: 10, emoji: "🤍" },
                { threshold: 100, emoji: "💛" },
                { threshold: 500, emoji: "❤️‍🔥" },
                { threshold: 1000, emoji: "🌟🫶🌟" },
                { threshold: 2000, emoji: "✨💟✨" },
                { threshold: 5000, emoji: "⚡️😵‍💫⚡" },
                { threshold: 10000, emoji: "✨⚡️😱⚡✨" }
            ]
        }),
        friend_locket_count_config: JSON.stringify({
            items: [
                { threshold: 0, icon_name: "heart" },
                { threshold: 1, icon_name: "heart.fill" },
                { threshold: 10, emoji: "🤍" },
                { threshold: 100, emoji: "💛" },
                { threshold: 500, emoji: "❤️‍🔥" },
                { threshold: 1000, emoji: "✨💗✨" },
                { threshold: 2000, emoji: "✨️⭐️✨" },
                { threshold: 5000, emoji: "✨💎✨" },
                { threshold: 10000, emoji: "✨🔐💛✨" }
            ]
        }),
        new_friends_monitoring_enabled: "true",
        improved_friend_suggestions: "true",
        show_friend_suggestions_by_default: "true",
        emoji_friend_suggestions: "true",
        prompt_contact_permissions_on_search: "true",
        populate_phone_numbers_from_suggest_friends: "true",
        hide_friends_enabled: "true",
        hide_invite_links: "false",
        hide_skip_contacts: "true",
        show_all_contacts: "true",
        show_invite_suggestions: "true",
        show_no_friends_bottom_sheet: "false",
        signup_allow_skip_add_friends: "true",
        audience_selection_enabled: "true",
        post_audience_selection_enabled: "true",
        private_moment_enabled: "true",
        private_moments_enabled: "true",
        friends_posting_enabled: "true",
        can_create_friends_posting: "true"
    });

    // ============================================================
    // 5. MOMENTS, STREAK, CHAT & TƯƠNG TÁC
    // ============================================================
    try {
        var streak = JSON.parse(obj.entries.streak_config || "{}");
        streak.minimum_recovery_count = 0;
        streak.minimum_display_count = 0;
        obj.entries.streak_config = JSON.stringify(streak);
    } catch (e) { }

    Object.assign(obj.entries, {
        moment_views_enabled: "true",
        moment_views_v2: "true",
        record_moment_views: "true",
        notify_moment_views: "true",
        get_moment_views_as_cloud_function: "true",
        moment_reactions_v2: "true",
        chat_reactions_enabled: "true",
        conversation_reactions: "true",
        emoji_reaction_numeric_text_transition_enabled: "true",
        typing_indicators_enabled: "true",
        unsend_message_enabled: "true",
        reply_prototype_enabled: "true",
        history_activity_reply_enabled: "true",
        messages_integration: "true",
        conversations_enabled: "true",
        fetch_moments_in_conversation: "true",
        hide_chat_button: "false",
        groups_enabled: "true",
        send_to_self_only_mode: "always_enabled",
        time_travel_rewind_v2_enabled: "true",
        calendar_delete_moment_enabled: "true",
        calendar_rewind_enabled: "false",
        locket_yearbook_story_sharing_encouraged: "true",
        rollcall_enabled: "true",
        rollcall_comment_actions: "true",
        rollcall_comment_replies: "true",
        rollcall_live_activity_enabled: "true",
        rollcall_memories_streaks_enabled: "true",
        rollcall_profile_button: "true",
        rollcall_prompt_export_after_share: "true",
        rollcall_confirm_skip_tagging: "false",
        rollcall_tap_to_tag_enabled: "false"
    });

    // ============================================================
    // 6. WIDGET, THÔNG BÁO & GIAO DIỆN (JOURNAL / PROFILE)
    // Tự động xoay khung viền widget theo từng ngày trong tuần:
    // Thứ 2: Mèo phi hành gia tím
    // Thứ 3: Rồng mecha đỏ đen
    // Thứ 4: Thỏ trúc xanh
    // Thứ 5: Em bé gấu nơ
    // Thứ 6: Phi hành gia hoàng gia vàng xanh
    // Thứ 7: Mèo cyber neon xanh
    // Chủ Nhật: Robot phi hành gia cam gamer
    // ============================================================
    var dailyFrames = {
        1: { name: "mon", uid: "frame_mon_galaxy_cat", url: "https://i.ibb.co/TpKpJgc/C798-D8-EB-981-A-425-D-B332-6-D7-F6553-B685.png" },
        2: { name: "tue", uid: "frame_tue_mecha_dragon", url: "https://i.ibb.co/8gGk8Vvp/5-FCAB7-BF-B03-A-4-B45-8501-3-DAAA9-EC191-E.png" },
        3: { name: "wed", uid: "frame_wed_bamboo_rabbit_v2", url: "https://i.ibb.co/27ytZjVF/C521-FCF4-0-BA4-4-C74-840-F-32-CAD11-EA417.png" },
        4: { name: "thu", uid: "frame_thu_baby_bear_v2", url: "https://i.ibb.co/Z6M89P87/93-F73-A5-E-7-B14-41-D3-A40-F-B3-F0-B571-A3-D8.png" },
        5: { name: "fri", uid: "frame_fri_astro_boy", url: "https://i.ibb.co/twZ7b868/8-E74-BE20-D2-A2-48-EF-96-DB-8722-DCBD2-DAF.png" },
        6: { name: "sat", uid: "frame_sat_cyber_cat", url: "https://i.ibb.co/Jw36rXdZ/39-A797-C1-C6-D9-4781-ADB6-D4-FB8-DFE3-A58.png" },
        0: { name: "sun", uid: "frame_sun_robot_gamer", url: "https://i.ibb.co/wZ3c121C/094470-A6-D843-43-A3-A2-AF-0-CA6-AA6-B446-F.png" }
    };

    // Tính chuẩn múi giờ Việt Nam (UTC+7) kể cả trong tiến trình VPN ngầm của iOS
    var nowUtc = new Date();
    var vnTime = new Date(nowUtc.getTime() + (7 * 60 * 60 * 1000));
    var currentDay = vnTime.getUTCDay(); // 0 = CN, 1 = T2, ..., 6 = T7
    var todayFrame = dailyFrames[currentDay] || dailyFrames[1];
    var dayUid = todayFrame.uid + "_" + vnTime.getUTCFullYear() + "_" + (vnTime.getUTCMonth() + 1) + "_" + vnTime.getUTCDate();

    Object.assign(obj.entries, {
        widget_frame_event_max_images: "5",
        android_widget_frame_event_enabled: "true",
        ios_widget_frame_event_enabled: "true",
        widget_frame_event_enabled: "true",
        widget_badge_enabled: "true",
        widget_badge_v2: "true",
        always_show_widget_in_full_color: "true",
        widget_stale_state_enabled: "false",
        widget_last_sent_indicator: "false",
        widget_sync_token_reload_mode: "clearTokenNever",
        widget_frame_event: JSON.stringify({
            uid: dayUid,
            url: todayFrame.url,
            use_local_time_zone: true,
            placement: "below",
            start_at: "2020-01-01T00:00:00",
            end_at: "2099-12-31T23:59:59"
        }),
        live_activity_onboarding: "true",
        live_activity_onboarding_variant: "friending",
        register_live_activity_push_to_start_token: "true",
        live_activity_remove_stale_start_token: "true",
        notification_preferences_live_activities: "true",
        notification_preferences: "true",
        notification_reply_body_visible: "true",
        prompt_notification_permissions_after_friending: "true",
        activity_bar_enabled: "true",
        journal_activity_bar_enabled: "true",
        journal_settings: JSON.stringify({
            debug_menu_enabled: false,
            focus_animation: true,
            compact_header: true,
            friends_button: true,
            reverse_scroll_direction: false,
            streak_visualization: true,
            streak_visualization_style: "gradient",
            streak_header_minimum_count: 0,
            streak_visualization_minimum_count: 2,
            overlay_indicators: { location: true, music: true, static_content: true, weather: true }
        }),
        qr_code_config: JSON.stringify({ profile_enabled: true, scanning_enabled: true }),
        save_qr_profile_menu: "true",
        custom_profile_pics: "true",
        profile_menu_v2_enabled: "true"
    });

    // ============================================================
    // 7. HỆ THỐNG, CACHE & STORAGE CDN
    // ============================================================
    Object.assign(obj.entries, {
        cdn_domain_replacements: JSON.stringify({
            "firebasestorage.googleapis.com": "cdn.locketcamera.com"
        }),
        cdn_domain_replacements_video: "true",
        storage_bucket: "gs://locket-img",
        storage_bucket_video: "gs://locket-video",
        image_cache_max_age_sec: "157680000",
        image_cache_max_size: "400000000",
        history_cache_age_days: "1000",
        user_cache_max_age_sec: "691200",
        friends_cache_max_age_sec: "2592000",
        image_fetch_cache: "true",
        image_cache_use_shared: "true",
        use_doc_dir_for_image_cache: "true",
        efficient_history_cache_invalidation: "true",
        timestamp_based_history_fetches: "true",
        get_latest_moment_v2: "true",
        fetch_users_from_cloud_function: "true",
        refresh_interval: "60",
        firestore_refresh_v2: "true",
        firestore_refresh_v3: "true",
        keychain_access_retries: "true",
        blocked_users_cached_sync_enabled: "true",
        join_testflight_enabled: "true",
        safety_center: "true",
        help_center: "true",
        support_v2: "true",
        privacy_choices_setting: "true",
        request_att_permission: "true",
        invite_link_preview_variant: "4",
        share_history_config: JSON.stringify({ prompt_enabled: false, fetching_enabled: true }),
        share_history_prompt_enabled: "false",
        use_thumbnails_for_sharing: "true",
        use_thumbnails_in_timeline: "true",
        persist_onboarding_step: "true",
        onboarding_contact_permission_step: "true"
    });

    // ============================================================
    // 8. OVERLAY & CUSTOM CAPTIONS
    // ============================================================
    Object.assign(obj.entries, {
        overlay_navigator_enabled: "true",
        overlays_v2_config: JSON.stringify({ suggestions_enabled: true }),
        captions_enabled: "true",
        music_caption_enabled: "true",
        music_caption_song_preview_enabled: "true",
        link_caption_link_enabled: "true",
        overlay_dynamic_captions: JSON.stringify([
            "standard", "poll", "color_palette", "review", "breaking_news", "music", "location",
            "weather", "time", "streak", "star_sign", "party_time", "locket_count",
            "good_morning", "goodnight", "ootd", "miss_you", "custom", "phunu_2010", "halloween_2026"
        ]),
        overlay_items: JSON.stringify([
            {
                section: "⚙️ Tính năng & General",
                items: [
                    {"overlay_id": "caption:standard", "source": "local", "caption": {"type": "standard"}},
                    {"overlay_id": "caption:review", "source": "local", "caption": {"type": "review"}},
                    {"overlay_id": "caption:music", "source": "local", "caption": {"type": "music"}},
                    {"overlay_id": "caption:location", "source": "local", "caption": {"type": "location"}},
                    {"overlay_id": "caption:weather", "source": "local", "caption": {"type": "weather"}},
                    {"overlay_id": "caption:time", "source": "local", "caption": {"type": "time"}},
                    {"overlay_id": "caption:streak", "source": "local", "caption": {"type": "streak"}},
                    {"overlay_id": "caption:star_sign", "source": "local", "caption": {"type": "star_sign"}},
                    {"overlay_id": "caption:poll", "source": "local", "caption": {"type": "poll"}},
                    {"overlay_id": "caption:color_palette", "source": "local", "caption": {"type": "color_palette"}},
                    {"overlay_id": "caption:locket_count", "source": "local", "caption": {"type": "locket_count"}},
                    {"overlay_id": "caption:breaking_news", "source": "local", "caption": {"type": "breaking_news"}}
                ]
            },
            {
                section: "👑 Locket Gold by HoSyBinh 👑",
                items: [
                    {"overlay_id": "caption:king_of_locket", "source": "remote", "caption": {"background": {"colors": ["#FFD700", "#FF8C00", "#FF007F"]}, "icon": {"data": "👑", "type": "emoji"}, "max_lines": 1, "text": "Bố m là vua", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:Ho_Sy_Binh", "source": "remote", "caption": {"background": {"colors": ["#FF8FAB", "#FFC2D1", "#FFE5EC"]}, "icon": {"data": "☑️", "type": "emoji"}, "max_lines": 1, "text": "Ho Sy Binh", "text_color": "#8A304F", "type": "static_content"}},
                    {"overlay_id": "caption:locket_god", "source": "remote", "caption": {"background": {"colors": ["#0F2027", "#203A43", "#2C5364"]}, "icon": {"data": "⚡", "type": "emoji"}, "max_lines": 1, "text": "⚡ Locket God", "text_color": "#FFD700", "type": "static_content"}},
                    {"overlay_id": "caption:cu", "source": "remote", "caption": {"background": {"colors": ["#FFD6A5", "#FFF1A8", "#FFC4D6"]}, "max_lines": 1, "text": "Cu 🐎", "text_color": "#633B24", "type": "static_content"}},
                    {"overlay_id": "caption:tuat", "source": "remote", "caption": {"background": {"colors": ["#2C1A0E", "#5D4037", "#D7A86E"]}, "icon": {"data": "🐕", "type": "emoji"}, "max_lines": 1, "text": "Tuất", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:snake_vibes", "source": "remote", "caption": {"background": {"colors": ["#2E7D32", "#66BB6A"]}, "icon": {"data": "🐍", "type": "emoji"}, "max_lines": 1, "text": "Snake Vibes", "localized_text": {"en": "Snake Vibes", "vn": "Chất rắn"}, "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:du_an_ma", "source": "remote", "caption": {"background": {"colors": ["#263238", "#455A64"]}, "icon": {"data": "👻", "type": "emoji"}, "max_lines": 1, "text": "dự án ma", "text_color": "#FFFFFFE6", "type": "static_content"}}
                ]
            },
            {
                section: "🔥 Trend 2026 & Quốc Dân",
                items: [
                    {"overlay_id": "caption:gz26_1", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đậm chất nghệ, chuẩn điện ảnh 🎞️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎞️"}, "background": {"colors": ["#141E30", "#243B55"]}}},
                    {"overlay_id": "caption:gz26_2", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Vô tri nhưng mà dễ thương 🫧", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🫧"}, "background": {"colors": ["#A18CD1", "#FBC2EB"]}}},
                    {"overlay_id": "caption:gz26_3", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Sĩ diện là thứ duy nhất anh có 😎", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "😎"}, "background": {"colors": ["#0F2027", "#2C5364"]}}},
                    {"overlay_id": "caption:gz26_4", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Nín đi, để anh lo cho 🫶", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🫶"}, "background": {"colors": ["#FF758C", "#FF7EB3"]}}},
                    {"overlay_id": "caption:gz26_5", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đang bận tỏa sáng, đừng làm phiền ✨", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "✨"}, "background": {"colors": ["#F7971E", "#FFD200"]}}},
                    {"overlay_id": "caption:gz26_6", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Flex nhẹ một chút không sao đâu 💎", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "💎"}, "background": {"colors": ["#00C9FF", "#92FE9D"]}}},
                    {"overlay_id": "caption:gz26_7", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Trộm vía hôm nay xinh xỉu 🌸", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🌸"}, "background": {"colors": ["#FF9A9E", "#FECFEF"]}}},
                    {"overlay_id": "caption:gz26_8", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Lên đồ đi healing thôi mấy ní 🌿", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🌿"}, "background": {"colors": ["#11998E", "#38EF7D"]}}},
                    {"overlay_id": "caption:gz26_9", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Khỏi cần filter, bản thân đã là nghệ thuật 🎨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎨"}, "background": {"colors": ["#8E2DE2", "#4A00E0"]}}},
                    {"overlay_id": "caption:gz26_10", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Vibe này đúng gu chưa mấy bà? 💅", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💅"}, "background": {"colors": ["#EC008C", "#FC6767"]}}},
                    {"overlay_id": "caption:gz26_11", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Sống ảo là đam mê, deadline là phụ 📸", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "📸"}, "background": {"colors": ["#667EEA", "#764BA2"]}}},
                    {"overlay_id": "caption:gz26_12", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Tâm trạng 100% pin, nhan sắc 1000 điểm 🔋", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🔋"}, "background": {"colors": ["#56AB2F", "#A8E063"]}}},
                    {"overlay_id": "caption:gz26_13", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đúng người đúng thời điểm 💘", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💘"}, "background": {"colors": ["#F857A6", "#FF5858"]}}},
                    {"overlay_id": "caption:gz26_14", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Hôm nay trời đẹp, em đẹp hơn ☀️", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "☀️"}, "background": {"colors": ["#FFAFBD", "#FFC3A0"]}}},
                    {"overlay_id": "caption:gz26_15", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Capybara không quạu, đời mới chill 🍊", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🍊"}, "background": {"colors": ["#F6D365", "#FDA085"]}}},
                    {"overlay_id": "caption:gz26_16", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Một ly Matcha Latte giải cứu thế giới 🍵", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🍵"}, "background": {"colors": ["#56AB2F", "#A8E063"]}}},
                    {"overlay_id": "caption:gz26_17", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Lướt Threads thấy toàn người giàu 💸", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💸"}, "background": {"colors": ["#232526", "#414345"]}}},
                    {"overlay_id": "caption:gz26_18", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Lowkey nhưng mà chất lượng cao 🖤", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🖤"}, "background": {"colors": ["#000000", "#434343"]}}},
                    {"overlay_id": "caption:gz26_19", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Tín hiệu vũ trụ gửi tới bạn 🪐", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🪐"}, "background": {"colors": ["#4776E6", "#8E54E9"]}}},
                    {"overlay_id": "caption:gz26_20", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Main Character Energy 🎬✨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎬"}, "background": {"colors": ["#DA22FF", "#9733EE"]}}},
                    {"overlay_id": "caption:gz26_21", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Không giàu nhưng mà sang chảnh 🥂", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🥂"}, "background": {"colors": ["#C79081", "#DFA579"]}}},
                    {"overlay_id": "caption:gz26_22", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đứng hình mất 5 giây vì quá đẹp 😳", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "😳"}, "background": {"colors": ["#FF512F", "#DD2476"]}}},
                    {"overlay_id": "caption:sec2_1", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đỉnh nóc, kịch trần, bay phấp phới 🚀", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🚀"}, "background": {"colors": ["#FF416C", "#8A2387"]}}},
                    {"overlay_id": "caption:sec2_2", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đúng nhận, sai cãi 🍉", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🔮"}, "background": {"colors": ["#11998E", "#38EF7D"]}}},
                    {"overlay_id": "caption:sec2_3", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Mãi mận, mãi keo 🥭", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🥭"}, "background": {"colors": ["#F7971E", "#FFD200"]}}},
                    {"overlay_id": "caption:sec2_4", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Keo lì, tái châu 🧋", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🧋"}, "background": {"colors": ["#D39D38", "#67B26F"]}}},
                    {"overlay_id": "caption:sec2_5", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Slay quá! 💅✨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💅"}, "background": {"colors": ["#FC466B", "#3F5EFB"]}}},
                    {"overlay_id": "caption:sec2_6", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Xin vía ✨", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "✨"}, "background": {"colors": ["#FFE259", "#FFA751"]}}},
                    {"overlay_id": "caption:sec2_8", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Bất ngờ chưa bà già? 👵", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎉"}, "background": {"colors": ["#F953C6", "#B91D73"]}}},
                    {"overlay_id": "caption:sec2_9", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Bing chilling 🍦", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🍦"}, "background": {"colors": ["#A1C4FD", "#C2E9FB"]}}},
                    {"overlay_id": "caption:sec2_10", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "À lôi 🏔️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "⛰️"}, "background": {"colors": ["#134E5E", "#71B280"]}}},
                    {"overlay_id": "caption:sec2_11", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Lần đầu tiên trái thanh long có trong mì tôm 🍜🐉", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🍜"}, "background": {"colors": ["#EC008C", "#FC6767"]}}},
                    {"overlay_id": "caption:sec2_12", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Cơm nước gì chưa người đẹp? 🍲", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🍚"}, "background": {"colors": ["#FF9966", "#FF5E62"]}}},
                    {"overlay_id": "caption:sec2_13", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Cái loại trốc tru 🐃💨", "text_color": "#0B2545", "icon": {"type": "emoji", "data": "🐃💨"}, "background": {"colors": ["#89F7FE", "#66A6FF"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec2_22", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Ăn nói xà lơ quá chừng 🤡🎪", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🤡🎪"}, "background": {"colors": ["#8A2387", "#E94057"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec2_23", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đúng còn đúng cái nịt 💸🎋", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💸🎋"}, "background": {"colors": ["#56AB2F", "#A8E063"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec2_24", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "À lôi, noọng ơi à lôi ⛰️🎸", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "⛰️🎸"}, "background": {"colors": ["#134E5E", "#71B280"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec2_25", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Thanh long trong mì tôm 🍜🐉", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🍜🐉"}, "background": {"colors": ["#EC008C", "#FC6767"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec2_26", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Mãi mận, mãi keo, mãi mọng 🥭✨", "text_color": "#2C1E00", "icon": {"type": "emoji", "data": "🥭✨"}, "background": {"colors": ["#F7971E", "#FFD200"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec2_32", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Bing chilling mát lạnh 🍦🍧", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🍦🍧"}, "background": {"colors": ["#A1C4FD", "#C2E9FB"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec2_34", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Không trượt phát nào 🎯👌", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎯👌"}, "background": {"colors": ["#11998E", "#38EF7D"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec2_35", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Á đù ghê chưa 😱💥", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "😱💥"}, "background": {"colors": ["#FF512F", "#DD2476"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec2_36", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Ủa em làm sao zợ? 🤷‍♀️❓", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🤷‍♀️❓"}, "background": {"colors": ["#B993D6", "#8CA6DB"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec2_37", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Cũng ra gì và này nọ đấy 🕶️👌", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🕶️👌"}, "background": {"colors": ["#434343", "#000000"]}, "border": {"color": "#FFFFFF", "width": 1.5}}}
                ]
            },
            {
                section: "💕 Tình Yêu & Cơm Chó",
                items: [
                    {"overlay_id": "caption:toi_nho_em", "source": "remote", "caption": {"background": {"colors": ["#FFFFFF", "#6D9EEB"]}, "max_lines": 1, "text": "보고 싶어 🥺", "text_color": "#000000E6", "type": "static_content"}},
                    {"overlay_id": "caption:miss_you", "source": "remote", "caption": {"background": {"colors": ["#EC0C00", "#FF493F"]}, "icon": {"data": "🥰", "type": "emoji"}, "max_lines": 1, "text": "Miss you", "text_color": "#FFFFFFDB", "type": "static_content"}},
                    {"overlay_id": "caption:em_nho_anhh", "source": "remote", "caption": {"background": {"colors": ["#FF6B81", "#FF8E9E", "#FFB3C6"]}, "icon": {"data": "🥺", "type": "emoji"}, "max_lines": 1, "text": "em nhớ anhh", "text_color": "#8C1938", "type": "static_content"}},
                    {"overlay_id": "caption:nho_anh_phien", "source": "remote", "caption": {"background": {"colors": ["#F0B5CB", "#F6D0DF", "#DCCAF0"]}, "icon": {"data": "🥺", "type": "emoji"}, "max_lines": 1, "text": "nhớ anh tới mức hơi phiền", "text_color": "#70445A", "type": "static_content"}},
                    {"overlay_id": "caption:i_love_you", "source": "remote", "caption": {"background": {"colors": ["#FF8FAB", "#FFC2D1", "#FFE5EC"]}, "icon": {"data": "💗", "type": "emoji"}, "max_lines": 1, "text": "i love you", "text_color": "#8A304F", "type": "static_content"}},
                    {"overlay_id": "caption:yeu_cuc_dang", "source": "remote", "caption": {"background": {"colors": ["#F2B5C8", "#F8D5D9", "#F6E5D2"]}, "icon": {"data": "🎀", "type": "emoji"}, "max_lines": 1, "text": "yêu cục dàng", "text_color": "#754454", "type": "static_content"}},
                    {"overlay_id": "caption:yeu_emmm", "source": "remote", "caption": {"background": {"colors": ["#F2AFC6", "#F7C9D9", "#E5CFF4"]}, "icon": {"data": "💗", "type": "emoji"}, "max_lines": 1, "text": "Yeu Emmm", "text_color": "#70445C", "type": "static_content"}},
                    {"overlay_id": "caption:yeu_anhhh", "source": "remote", "caption": {"background": {"colors": ["#B8C9F2", "#D5DDF8", "#E8CFF0"]}, "icon": {"data": "🫶", "type": "emoji"}, "max_lines": 1, "text": "Yeu Anhhh", "text_color": "#414C72", "type": "static_content"}},
                    {"overlay_id": "caption:baby_love", "source": "remote", "caption": {"background": {"colors": ["#FFB6C1", "#FF69B4", "#FF1493"]}, "icon": {"data": "🧸", "type": "emoji"}, "max_lines": 1, "text": "Baby Love 💖", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:muon_duoc_om", "source": "remote", "caption": {"background": {"colors": ["#FF9A9E", "#FECFEF"]}, "icon": {"data": "🫂", "type": "emoji"}, "max_lines": 1, "text": "Muốn được ôm", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:cho_hun_mieng", "source": "remote", "caption": {"background": {"colors": ["#F3AFC7", "#F8D0D8", "#F4C9BB"]}, "icon": {"data": "😘", "type": "emoji"}, "max_lines": 1, "text": "cho hun miếng coi", "text_color": "#754252", "type": "static_content"}},
                    {"overlay_id": "caption:me_anh_me_ngu", "source": "remote", "caption": {"background": {"colors": ["#C4C8EF", "#DED3F4", "#EBCDE4"]}, "icon": {"data": "💤", "type": "emoji"}, "max_lines": 1, "text": "mê anh hơn mê ngủ", "text_color": "#4F4770", "type": "static_content"}},
                    {"overlay_id": "caption:be_be_can_do", "source": "remote", "caption": {"background": {"colors": ["#FF8FAB", "#FFC2D1", "#FFE5EC"]}, "icon": {"data": "🎀", "type": "emoji"}, "max_lines": 1, "text": "em bé cần được dỗ", "text_color": "#812D4A", "type": "static_content"}},
                    {"overlay_id": "caption:iu_thi_noi", "source": "remote", "caption": {"background": {"colors": ["#FFD166", "#FFE8A3", "#FFF3D0"]}, "icon": {"data": "🤭", "type": "emoji"}, "max_lines": 1, "text": "iu thì nói, đừng có ngại", "text_color": "#704510", "type": "static_content"}},
                    {"overlay_id": "caption:iu_hong_thi_bao", "source": "remote", "caption": {"background": {"colors": ["#FF6B6B", "#FF9999", "#FFD1C9"]}, "icon": {"data": "🎀", "type": "emoji"}, "max_lines": 1, "text": "iu hong thì bảo", "text_color": "#812626", "type": "static_content"}},
                    {"overlay_id": "caption:anh_thuong_em", "source": "remote", "caption": {"background": {"colors": ["#A0C4FF", "#BDE0FE", "#DFF3FF"]}, "icon": {"data": "🥹", "type": "emoji"}, "max_lines": 1, "text": "anh có thương em thiệt hong", "text_color": "#23466F", "type": "static_content"}},
                    {"overlay_id": "caption:yeu_em_nhiem_vu", "source": "remote", "caption": {"background": {"colors": ["#B7E4C7", "#D8F3DC", "#F0FFF1"]}, "icon": {"data": "🫡", "type": "emoji"}, "max_lines": 1, "text": "yêu em là nhiệm vụ cả đời", "text_color": "#24563A", "type": "static_content"}},
                    {"overlay_id": "caption:crush_nhin", "source": "remote", "caption": {"background": {"colors": ["#CDB4DB", "#E2CFEA", "#F3E5F5"]}, "icon": {"data": "🫠", "type": "emoji"}, "max_lines": 1, "text": "crush nhìn em một cái là xong", "text_color": "#593B68", "type": "static_content"}},
                    {"overlay_id": "caption:ngoai_le_cua_em", "source": "remote", "caption": {"background": {"colors": ["#80CBC4", "#B2DFDB", "#E0F2F1"]}, "icon": {"data": "🫶", "type": "emoji"}, "max_lines": 1, "text": "anh là ngoại lệ của em", "text_color": "#205953", "type": "static_content"}},
                    {"overlay_id": "caption:dang_ban_tuong_tu", "source": "remote", "caption": {"background": {"colors": ["#1A2980", "#26D0CE"]}, "icon": {"data": "💭", "type": "emoji"}, "max_lines": 1, "text": "Đang bận tương tư", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:mac_bay_tinh_yeu", "source": "remote", "caption": {"background": {"colors": ["#EE9CA7", "#FFDDE1"]}, "icon": {"data": "💘", "type": "emoji"}, "max_lines": 1, "text": "Mắc bẫy tình yêu", "text_color": "#000000E6", "type": "static_content"}},
                    {"overlay_id": "caption:minh_cuoi_nhau", "source": "remote", "caption": {"background": {"colors": ["#F0B8CD", "#F7D4DF", "#E7C9EF"]}, "icon": {"data": "💍", "type": "emoji"}, "max_lines": 1, "text": "hông ấy mình cưới nhau đi", "text_color": "#70465B", "type": "static_content"}},
                    {"overlay_id": "caption:wedding_time", "source": "remote", "caption": {"background": {"colors": ["#FFE4E1", "#E73C7E"]}, "icon": {"data": "💍", "type": "emoji"}, "max_lines": 1, "text": "Wedding Time!", "localized_text": {"en": "Wedding Time!", "vn": "Đám cưới nè!"}, "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:dating_time", "source": "remote", "caption": {"background": {"colors": ["#E91E63", "#F44336"]}, "icon": {"data": "💕", "type": "emoji"}, "max_lines": 1, "text": "Dating Time!", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:cam_thay_hanh_phuc", "source": "remote", "caption": {"background": {"colors": ["#EC407A", "#F8BBD0"]}, "icon": {"data": "🇻🇳", "type": "emoji"}, "max_lines": 1, "text": "Cảm thấy hạnh phúc", "localized_text": {"en": "Feeling Happy", "vn": "Cảm thấy hạnh phúc"}, "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:sec2_7", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Mai đẹt ti ni 💖", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🫶"}, "background": {"colors": ["#FF758C", "#FF7EB3"]}}},
                    {"overlay_id": "caption:sec2_18", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Mai đẹt ti ni của đời em 💖🫶", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💖🫶"}, "background": {"colors": ["#FF758C", "#FF7EB3"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec8_6", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Ngoan xinh yêu của anh đâu rồi? 🎀🧸", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎀🧸"}, "background": {"colors": ["#FF9A9E", "#FECFEF"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec8_7", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Em bé của anh mãi thôi ❤️🥰", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "❤️🥰"}, "background": {"colors": ["#FF5349", "#EB0C00"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec8_8", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Nhớ người yêu phát điên rồi nè 🥺🔥", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🥺🔥"}, "background": {"colors": ["#FF416C", "#FF4B2B"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec8_9", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Chỉ yêu mình em thôi nha 💍💐", "text_color": "#2C1E00", "icon": {"type": "emoji", "data": "💍💐"}, "background": {"colors": ["#FFE259", "#FFA751"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec8_10", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Vợ gọi về ăn cơm không dám cãi 🍲🏃", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🍲🏃"}, "background": {"colors": ["#FF8008", "#FFC837"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec8_13", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Yêu em 3000 lần 🌹✨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🌹✨"}, "background": {"colors": ["#ED213A", "#93291E"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec8_14", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Hôn một cái nà em iu 💋😘", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💋😘"}, "background": {"colors": ["#F857A6", "#FF5858"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec8_15", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Người yêu tuyệt vời nhất quả đất 🏆👑", "text_color": "#2C1E00", "icon": {"type": "emoji", "data": "🏆👑"}, "background": {"colors": ["#F7971E", "#FFD200"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec8_16", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Nhìn thấy em là thấy hạnh phúc 👀💕", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "👀💕"}, "background": {"colors": ["#FF9A9E", "#FECFEF"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec8_17", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Trái tim này thuộc về em 🔒❤️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🔒❤️"}, "background": {"colors": ["#D31027", "#EA384D"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec8_18", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đi đâu cũng nhớ em ✈️💌", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "✈️💌"}, "background": {"colors": ["#BA5370", "#F4E2D8"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec8_19", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Cục cưng số một trong lòng anh 💎🧸", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💎🧸"}, "background": {"colors": ["#F857A6", "#FF7EB3"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec8_20", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Cưới em ngay và luôn 💒👰", "text_color": "#2C1E00", "icon": {"type": "emoji", "data": "💒👰"}, "background": {"colors": ["#FFE259", "#FFA751"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec13_5", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Nhớ người yêu 🥰", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "❤️🔥"}, "background": {"colors": ["#EC0C00", "#FF493F"]}}}
                ]
            },
            {
                section: "💘 Thả Thính & Dễ Thương",
                items: [
                    {"overlay_id": "caption:feeling_cute", "source": "remote", "caption": {"background": {"colors": ["#F8BBD0", "#E91E63"]}, "icon": {"data": "🌷", "type": "emoji"}, "max_lines": 1, "text": "Feeling Cute", "localized_text": {"en": "Feeling Cute", "vn": "Cảm thấy dthw"}, "text_color": "#FFFFFFE5", "type": "static_content"}},
                    {"overlay_id": "caption:cutie_pie", "source": "remote", "caption": {"background": {"colors": ["#FFDEE9", "#FFB6C1", "#FF9AA2"]}, "icon": {"data": "🎀", "type": "emoji"}, "max_lines": 1, "text": "Cutie Pie 🌸", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:hello_kitty", "source": "remote", "caption": {"background": {"colors": ["#FFD1DC", "#FFB7C5", "#FFC0CB"]}, "icon": {"data": "🌸", "type": "emoji"}, "max_lines": 1, "text": "Hello Kitty 🐱", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:ngoan_xinh_iu", "source": "remote", "caption": {"background": {"colors": ["#F3C1D4", "#F8DDE5", "#E8CFF0"]}, "icon": {"data": "💗", "type": "emoji"}, "max_lines": 1, "text": "ngoan xinh iu của ai đây", "text_color": "#71465D", "type": "static_content"}},
                    {"overlay_id": "caption:gzlove_1", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Em là ngoại lệ duy nhất 💍", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💍"}, "background": {"colors": ["#FF4E50", "#F9D423"]}}},
                    {"overlay_id": "caption:gzlove_2", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Người yêu bảo không được xinh quá 🫣", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🫣"}, "background": {"colors": ["#FF9A9E", "#FAD0C4"]}}},
                    {"overlay_id": "caption:gzlove_3", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đang bận iu nhau, đừng ai gọi 📞", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "📞"}, "background": {"colors": ["#EE0979", "#FF6A00"]}}},
                    {"overlay_id": "caption:gzlove_4", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đi ăn với người thương 🍜❤️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🍜"}, "background": {"colors": ["#F953C6", "#B91D73"]}}},
                    {"overlay_id": "caption:gzlove_5", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Nhìn ảnh này là thấy nhớ rồi đó 🥺", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🥺"}, "background": {"colors": ["#A18CD1", "#FBC2EB"]}}},
                    {"overlay_id": "caption:gzlove_6", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Trà sữa có trân châu, anh có em 🧋", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🧋"}, "background": {"colors": ["#D3959B", "#BFE6BA"]}}},
                    {"overlay_id": "caption:gzlove_7", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Chốt đơn trái tim này chưa? 🛒💘", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💘"}, "background": {"colors": ["#FF416C", "#FF4B2B"]}}},
                    {"overlay_id": "caption:gzlove_8", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Góc nghiêng thần thánh gửi crush 📐✨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "✨"}, "background": {"colors": ["#654EA3", "#EAAFC8"]}}},
                    {"overlay_id": "caption:gzlove_9", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Em bé hôm nay ngoan lắm luôn 🎀", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🎀"}, "background": {"colors": ["#FBC2EB", "#A6C1EE"]}}},
                    {"overlay_id": "caption:gzlove_10", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Say cà phê không bằng say em ☕️💕", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "☕️"}, "background": {"colors": ["#603813", "#B29F94"]}}},
                    {"overlay_id": "caption:gzlove_11", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đánh dấu chủ quyền nhẹ 🚩❤️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "❤️"}, "background": {"colors": ["#CB2D3E", "#EF473A"]}}},
                    {"overlay_id": "caption:gzlove_12", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đi đâu cũng được, miễn là đi cùng nhau 🛵", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🛵"}, "background": {"colors": ["#00B4DB", "#0083B0"]}}},
                    {"overlay_id": "caption:gzlove_13", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Tình yêu 10 điểm không có nhưng 💯", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💯"}, "background": {"colors": ["#F857A6", "#FF5858"]}}},
                    {"overlay_id": "caption:gzlove_14", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Cần nạp vitamin người yêu gấp ⚡️❤️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "⚡️"}, "background": {"colors": ["#FC466B", "#3F5EFB"]}}},
                    {"overlay_id": "caption:gzlove_15", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Gửi một chiếc ảnh xinh cho ngày vui 💌", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💌"}, "background": {"colors": ["#FF758C", "#FF7EB3"]}}},
                    {"overlay_id": "caption:gzlove_16", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Anh ơi em đói, dẫn em đi ăn đi 🍕", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🍕"}, "background": {"colors": ["#FF8008", "#FFC837"]}}},
                    {"overlay_id": "caption:gzlove_17", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Độc thân vui tính, ai thích thì nhích 😉", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "😉"}, "background": {"colors": ["#1D976C", "#93F9B9"]}}},
                    {"overlay_id": "caption:gzlove_18", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Ngắm em đi đừng ngắm điện thoại nữa 📱", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "📱"}, "background": {"colors": ["#B24592", "#F15F79"]}}},
                    {"overlay_id": "caption:sec8_12", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Bắt đền người ta đó nha 🥺👉👈", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🥺👉👈"}, "background": {"colors": ["#FFAAA6", "#FF85A2"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec14_4", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Dễ thương xỉu up xỉu down 🥺🎀", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🥺🎀"}, "background": {"colors": ["#FF758C", "#FF7EB3"]}, "border": {"color": "#FFFFFF", "width": 1.5}}}
                ]
            },
            {
                section: "💅 Gen Z, Xéo Xắt & Cà Khịa",
                items: [
                    {"overlay_id": "caption:xinh_dep_tuyet_voi", "source": "remote", "caption": {"background": {"colors": ["#FC5C7D", "#6A82FB"]}, "icon": {"data": "💅", "type": "emoji"}, "max_lines": 1, "text": "Xinh đẹp tuyệt vời", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:hom_nay_slay", "source": "remote", "caption": {"background": {"colors": ["#C5B5E8", "#DDD0F2", "#F0C9DD"]}, "icon": {"data": "✨", "type": "emoji"}, "max_lines": 1, "text": "hôm nay cũng slay", "text_color": "#514368", "type": "static_content"}},
                    {"overlay_id": "caption:tinh_hoa_hoi_tu", "source": "remote", "caption": {"background": {"colors": ["#FFD700", "#FF8C00"]}, "icon": {"data": "✨", "type": "emoji"}, "max_lines": 1, "text": "Tinh hoa hội tụ", "text_color": "#000000E6", "type": "static_content"}},
                    {"overlay_id": "caption:xinh_gai_an_phim_1", "source": "remote", "caption": {"background": {"colors": ["#F77062", "#FE5196"]}, "icon": {"data": "💅", "type": "emoji"}, "max_lines": 1, "text": "Xinh gái ấn phím 1", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:xinh_la_tai_nang", "source": "remote", "caption": {"background": {"colors": ["#F0B5CA", "#F5D2DD", "#EAD1F0"]}, "icon": {"data": "🎀", "type": "emoji"}, "max_lines": 1, "text": "xinh là một loại tài năng", "text_color": "#70435B", "type": "static_content"}},
                    {"overlay_id": "caption:dep_trai_co_gi_sai", "source": "remote", "caption": {"background": {"colors": ["#FF5722", "#FFC107"]}, "icon": {"data": "😎", "type": "emoji"}, "max_lines": 1, "text": "Đẹp trai có gì sai", "text_color": "#000000E6", "type": "static_content"}},
                    {"overlay_id": "caption:dep_khong_ly_do", "source": "remote", "caption": {"background": {"colors": ["#E5B7CD", "#F0D0DC", "#DCCCF0"]}, "icon": {"data": "🪞", "type": "emoji"}, "max_lines": 1, "text": "đẹp không cần lý do", "text_color": "#67455C", "type": "static_content"}},
                    {"overlay_id": "caption:cha_nay_tu_luyen_ghe", "source": "remote", "caption": {"background": {"colors": ["#FFDEE9", "#B5FFFC", "#FAD0C4", "#FFD1FF"]}, "icon": {"data": "🪞", "type": "emoji"}, "max_lines": 1, "text": "Cha này tự luyến ghê", "text_color": "#000000E6", "type": "static_content"}},
                    {"overlay_id": "caption:phu_tinh_khong_phu_ban", "source": "remote", "caption": {"background": {"colors": ["#8E2DE2", "#4A00E0"]}, "icon": {"data": "🕶️", "type": "emoji"}, "max_lines": 1, "text": "Phụ tình không phụ bản", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:main_character", "source": "remote", "caption": {"background": {"colors": ["#D6B8E8", "#E8CDEB", "#F3D2D9"]}, "icon": {"data": "🎬", "type": "emoji"}, "max_lines": 1, "text": "main character của cuộc đời mình", "text_color": "#5A4366", "type": "static_content"}},
                    {"overlay_id": "caption:vibe_khong_phai_ai", "source": "remote", "caption": {"background": {"colors": ["#80D8FF", "#A0F0E0", "#D9FFF5"]}, "icon": {"data": "🪩", "type": "emoji"}, "max_lines": 1, "text": "vibe này ko phải ai cũng có", "text_color": "#174C58", "type": "static_content"}},
                    {"overlay_id": "caption:khi_chat", "source": "remote", "caption": {"background": {"colors": ["#FFB36B", "#FFD49B", "#FFF0C2"]}, "icon": {"data": "😎", "type": "emoji"}, "max_lines": 1, "text": "không hoàn hảo nhưng có khí chất", "text_color": "#713D20", "type": "static_content"}},
                    {"overlay_id": "caption:sieu_cap_ba_khi", "source": "remote", "caption": {"background": {"colors": ["#EC407A", "#F44336"]}, "icon": {"data": "🐉", "type": "emoji"}, "max_lines": 1, "text": "siêu cấp bá khí", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:ba_khi", "source": "remote", "caption": {"background": {"colors": ["#8EACCD", "#B5C8DE", "#D7C7E6"]}, "icon": {"data": "😎", "type": "emoji"}, "max_lines": 1, "text": "bá khí ngang ngược", "text_color": "#35475D", "type": "static_content"}},
                    {"overlay_id": "caption:du_ba_khi_chua", "source": "remote", "caption": {"background": {"colors": ["#CBB4DE", "#DFCBEA", "#F2E3F7"]}, "icon": {"data": "👑", "type": "emoji"}, "max_lines": 1, "text": "Đủ bá khí chưa?", "text_color": "#4C385C", "type": "static_content"}},
                    {"overlay_id": "caption:oach_xa_lach", "source": "remote", "caption": {"background": {"colors": ["#11998E", "#38EF7D"]}, "icon": {"data": "🥬", "type": "emoji"}, "max_lines": 1, "text": "oách xà lách", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:cung_cung_di", "source": "remote", "caption": {"background": {"colors": ["#FF7043", "#FF8A50", "#FFCA70"]}, "icon": {"data": "🚀", "type": "emoji"}, "max_lines": 1, "text": "Cũng cứng đi", "text_color": "#592313", "type": "static_content"}},
                    {"overlay_id": "caption:ra_duong_ne_moi_anh", "source": "remote", "caption": {"background": {"colors": ["#BCC5D6", "#D7DEEA", "#EDE8F5"]}, "icon": {"data": "🕶️", "type": "emoji"}, "max_lines": 1, "text": "Ra đường nể mỗi anh", "text_color": "#384358", "type": "static_content"}},
                    {"overlay_id": "caption:nhin_la_biet_uy_tin", "source": "remote", "caption": {"background": {"colors": ["#2980B9", "#2C3E50"]}, "icon": {"data": "👌", "type": "emoji"}, "max_lines": 1, "text": "Nhìn là biết uy tín", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:flex_den_hoi_tho_cuoi", "source": "remote", "caption": {"background": {"colors": ["#00BFA5", "#64E8C8", "#C4FFF0"]}, "icon": {"data": "💎", "type": "emoji"}, "max_lines": 1, "text": "Flex đến hơi thở cuối", "text_color": "#064D43", "type": "static_content"}},
                    {"overlay_id": "caption:tui_khong_hon_thua", "source": "remote", "caption": {"background": {"colors": ["#8E2430", "#C0394B", "#F08A8E"]}, "icon": {"data": "😎", "type": "emoji"}, "max_lines": 1, "text": "tui không hơn thua, tui hơn hẳn", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:hon_hom_qua", "source": "remote", "caption": {"background": {"colors": ["#B9D7D0", "#D6E6D7", "#E8DFC6"]}, "icon": {"data": "🫶", "type": "emoji"}, "max_lines": 1, "text": "tui không hơn ai, tui hơn hôm qua", "text_color": "#3F554E", "type": "static_content"}},
                    {"overlay_id": "caption:khong_phai_gu", "source": "remote", "caption": {"background": {"colors": ["#FF6F91", "#FF9A9E", "#FFD1BA"]}, "icon": {"data": "💅", "type": "emoji"}, "max_lines": 1, "text": "không phải gu của tất cả, may quá", "text_color": "#70243D", "type": "static_content"}},
                    {"overlay_id": "caption:quan_trong_lam", "source": "remote", "caption": {"background": {"colors": ["#7566D9", "#9B8AFB", "#D2C8FF"]}, "icon": {"data": "💅", "type": "emoji"}, "max_lines": 1, "text": "ủa tưởng mình quan trọng lắm?", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:cai_net_ky", "source": "remote", "caption": {"background": {"colors": ["#B7D96C", "#D9ED9A", "#F1F7C8"]}, "icon": {"data": "😒", "type": "emoji"}, "max_lines": 1, "text": "cái nết kỳ ghê", "text_color": "#35451B", "type": "static_content"}},
                    {"overlay_id": "caption:ghet_dua_kia_ghe", "source": "remote", "caption": {"background": {"colors": ["#52647A", "#7D91A8", "#BBC9D8"]}, "icon": {"data": "😒", "type": "emoji"}, "max_lines": 1, "text": "ghét đứa kia ghê 😒", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:khong_ghet_khong_ua", "source": "remote", "caption": {"background": {"colors": ["#FFAB40", "#FFD180", "#FFF0C2"]}, "icon": {"data": "😒", "type": "emoji"}, "max_lines": 1, "text": "không ghét, chỉ không ưa", "text_color": "#633B12", "type": "static_content"}},
                    {"overlay_id": "caption:che_manh", "source": "remote", "caption": {"background": {"colors": ["#FF4E50", "#F9D423"]}, "icon": {"data": "👎", "type": "emoji"}, "max_lines": 1, "text": "Chê mạnh", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:chua_du_wow", "source": "remote", "caption": {"background": {"colors": ["#FFD1DC", "#FFB7C5", "#FFE4E1"]}, "icon": {"data": "🎀", "type": "emoji"}, "max_lines": 1, "text": "Chưa đủ wow", "text_color": "#6E4254", "type": "static_content"}},
                    {"overlay_id": "caption:roi_let_luon", "source": "remote", "caption": {"background": {"colors": ["#FF9A9E", "#FECFEF", "#FBC2EB", "#A6C1EE"]}, "icon": {"data": "💅", "type": "emoji"}, "max_lines": 1, "text": "rồi lét luôn", "text_color": "#000000E6", "type": "static_content"}},
                    {"overlay_id": "caption:roi_gay_luon", "source": "remote", "caption": {"background": {"colors": ["#FF6EC7", "#7873F5", "#4ADEDE", "#FFE66D"]}, "icon": {"data": "🌈", "type": "emoji"}, "max_lines": 1, "text": "rồi gay luôn", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:sec2_20", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Thân chưa mà giỡn? 🤨✋", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🤨✋"}, "background": {"colors": ["#BA8B02", "#181818"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec2_28", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Tôi tưởng ai cũng có chứ? 💅💁‍♀️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💅💁‍♀️"}, "background": {"colors": ["#5433FF", "#20BDFF"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec2_30", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Tao thấy mà tao tức á! 😤💢", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "😤💢"}, "background": {"colors": ["#D31027", "#EA384D"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec6_2", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Ai hỏi? 🤷‍♂️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "❓"}, "background": {"colors": ["#232526", "#414345"]}}},
                    {"overlay_id": "caption:sec6_3", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Ai mượn? 💅", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💅"}, "background": {"colors": ["#EE9CA7", "#FFDDE1"]}}},
                    {"overlay_id": "caption:sec6_6", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Làm quá nó ô dề 🤦‍♂️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎭"}, "background": {"colors": ["#E65C00", "#F9D423"]}}},
                    {"overlay_id": "caption:sec6_8", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Ăn nói xà lơ 🤡", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎪"}, "background": {"colors": ["#8A2387", "#E94057"]}}},
                    {"overlay_id": "caption:sec6_9", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Thua Gia Cát Lượng đúng cây quạt 🪭", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🪭"}, "background": {"colors": ["#4E54C8", "#8F94FB"]}}},
                    {"overlay_id": "caption:sec6_10", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Tôi tưởng ai cũng có chứ ta 💅", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💁‍♀️"}, "background": {"colors": ["#5433FF", "#20BDFF"]}}},
                    {"overlay_id": "caption:sec6_11", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Bạn nói thế thì tôi chịu 🙃", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🤷‍♀️"}, "background": {"colors": ["#434343", "#000000"]}}},
                    {"overlay_id": "caption:sec6_14", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Ê, ý là… 👀", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🤫"}, "background": {"colors": ["#1F4037", "#99F2C8"]}}},
                    {"overlay_id": "caption:sec6_15", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Không ấy thì mình… 🤫", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "👉👈"}, "background": {"colors": ["#614385", "#516395"]}}},
                    {"overlay_id": "caption:sec13_1", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Hôm nay quá là Slay 💅✨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💅"}, "background": {"colors": ["#FC466B", "#3F5EFB"]}}}
                ]
            },
            {
                section: "🤡 Meme, Vô Tri & Tấu Hài",
                items: [
                    {"overlay_id": "caption:cuoi_vcl_m_oi", "source": "remote", "caption": {"background": {"colors": ["#F7971E", "#FFD200", "#FFEE58"]}, "icon": {"data": "😂", "type": "emoji"}, "max_lines": 1, "text": "Cười vcl m oi", "text_color": "#000000E6", "type": "static_content"}},
                    {"overlay_id": "caption:cuoi_xiu", "source": "remote", "caption": {"background": {"colors": ["#FFEB3B", "#FF9800"]}, "icon": {"data": "😎", "type": "emoji"}, "max_lines": 1, "text": "Cười xỉu", "text_color": "#000000E6", "type": "static_content"}},
                    {"overlay_id": "caption:luon_vui_tuoi", "source": "remote", "caption": {"background": {"colors": ["#00F2FE", "#4FACFE"]}, "icon": {"data": "🤡", "type": "emoji"}, "max_lines": 1, "text": "Luôn vui tươi", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:con_vien_la_lan", "source": "remote", "caption": {"background": {"colors": ["#A8C3A0", "#DCE5D1"]}, "icon": {"data": "🍂", "type": "emoji"}, "max_lines": 1, "text": "côn viên lá làn", "text_color": "#344536", "type": "static_content"}},
                    {"overlay_id": "caption:gian_dang_iu_hong", "source": "remote", "caption": {"background": {"colors": ["#A8E6CF", "#D4F1BE", "#FFF1B6"]}, "icon": {"data": "🪳", "type": "emoji"}, "max_lines": 1, "text": "Gián đáng iu hong🎀", "text_color": "#315847", "type": "static_content"}},
                    {"overlay_id": "caption:nau_xoi", "source": "remote", "caption": {"background": {"colors": ["#B8E04A", "#D9F477", "#F5FFB8"]}, "icon": {"data": "🙀", "type": "emoji"}, "max_lines": 1, "text": "Nấu xói", "text_color": "#394713", "type": "static_content"}},
                    {"overlay_id": "caption:am_cha_hui", "source": "remote", "caption": {"background": {"colors": ["#F1C0D2", "#F5D9E1", "#E7D1F2"]}, "icon": {"data": "🎀", "type": "emoji"}, "max_lines": 1, "text": "ăm chã húi, bà chã hơm", "text_color": "#70475C", "type": "static_content"}},
                    {"overlay_id": "caption:hong_drama", "source": "remote", "caption": {"background": {"colors": ["#8A2387", "#E94057", "#F27121"]}, "icon": {"data": "🍿", "type": "emoji"}, "max_lines": 1, "text": "Hóng drama", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:ke_chuyen_nghe_choi", "source": "remote", "caption": {"background": {"colors": ["#8A2387", "#E94057"]}, "icon": {"data": "🍿", "type": "emoji"}, "max_lines": 1, "text": "Kể chuyện nghe chơi", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:drama_ai_hong", "source": "remote", "caption": {"background": {"colors": ["#F0C4A8", "#F3D8B8", "#D8C6E5"]}, "icon": {"data": "🍿", "type": "emoji"}, "max_lines": 1, "text": "thân ai nấy lo, drama ai nấy hóng", "text_color": "#624736", "type": "static_content"}},
                    {"overlay_id": "caption:check_var", "source": "remote", "caption": {"background": {"colors": ["#11998E", "#38EF7D"]}, "icon": {"data": "📺", "type": "emoji"}, "max_lines": 1, "text": "Check VAR liền", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:co_bien_co_bien", "source": "remote", "caption": {"background": {"colors": ["#FF512F", "#F09819", "#FFD200"]}, "icon": {"data": "🚨", "type": "emoji"}, "max_lines": 1, "text": "Có biến có biến", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:so_ho_la_bao", "source": "remote", "caption": {"background": {"colors": ["#F5B8A9", "#F6D0B2", "#E8BFCB"]}, "icon": {"data": "🚨", "type": "emoji"}, "max_lines": 1, "text": "sơ hở là báo", "text_color": "#713F40", "type": "static_content"}},
                    {"overlay_id": "caption:bot_bao", "source": "remote", "caption": {"background": {"colors": ["#7AA6C2", "#B0C9D9", "#DCE8EF"]}, "icon": {"data": "🚨", "type": "emoji"}, "max_lines": 1, "text": "bớt báo giùm cái", "text_color": "#29485D", "type": "static_content"}},
                    {"overlay_id": "caption:ai_so_thi_di_ve", "source": "remote", "caption": {"background": {"colors": ["#B71C1C", "#FF5722"]}, "icon": {"data": "🏃", "type": "emoji"}, "max_lines": 1, "text": "ai sợ thì đi về", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:chay_ngay_di", "source": "remote", "caption": {"background": {"colors": ["#D31027", "#EA384D"]}, "icon": {"data": "🏃💨", "type": "emoji"}, "max_lines": 1, "text": "Chạy ngay đi", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:len_chua_khong_biet_lay_ai", "source": "remote", "caption": {"background": {"colors": ["#D7CCC8", "#EFEBE9", "#F5F5F0"]}, "icon": {"data": "🙏🥺", "type": "emoji"}, "max_lines": 1, "text": "lên chùa không biết lạy ai", "text_color": "#5D4037", "type": "static_content"}},
                    {"overlay_id": "caption:dam_nhau_khong", "source": "remote", "caption": {"background": {"colors": ["#E53935", "#FF7043"]}, "icon": {"data": "🥊", "type": "emoji"}, "max_lines": 1, "text": "đấm nhau không", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:hao_han", "source": "remote", "caption": {"background": {"colors": ["#292E49", "#8E3B46", "#E09F3E"]}, "icon": {"data": "🗡️", "type": "emoji"}, "max_lines": 1, "text": "Hảo hán", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:mong_ton_hoa_sen", "source": "remote", "caption": {"background": {"colors": ["#D8B4E2", "#F8BBD0"]}, "icon": {"data": "🪷", "type": "emoji"}, "max_lines": 1, "text": "Mong tôn hoa sen thấy cảnh này", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:con_cai_nit", "source": "remote", "caption": {"background": {"colors": ["#D7CCC8", "#8D6E63"]}, "icon": {"data": "🧶", "type": "emoji"}, "max_lines": 1, "text": "còn cái nịt", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:minh_la_lop", "source": "remote", "caption": {"background": {"colors": ["#263238", "#455A64"]}, "icon": {"data": "🛞", "type": "emoji"}, "max_lines": 1, "text": "Mình là lốp", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:hay_ra_de_qua_a", "source": "remote", "caption": {"background": {"colors": ["#FFF59D", "#80DEEA"]}, "icon": {"data": "🥺", "type": "emoji"}, "max_lines": 1, "text": "Hay ra dẻ quá à!", "text_color": "#000000E6", "type": "static_content"}},
                    {"overlay_id": "caption:mac_co_qua_hai_oi", "source": "remote", "caption": {"background": {"colors": ["#FFB74D", "#F8BBD0"]}, "icon": {"data": "😭", "type": "emoji"}, "max_lines": 1, "text": "Mắc cỡ quá hai ơi", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:than_chua_ma_don", "source": "remote", "caption": {"background": {"colors": ["#607D8B", "#37474F"]}, "icon": {"data": "😔", "type": "emoji"}, "max_lines": 1, "text": "Thân chưa mà dỡn", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:ai_muon", "source": "remote", "caption": {"background": {"colors": ["#FF6B35", "#FF9F1C", "#FFE0A3"]}, "icon": {"data": "🤨", "type": "emoji"}, "max_lines": 1, "text": "ủa rồi ai mượn?", "text_color": "#6B2814", "type": "static_content"}},
                    {"overlay_id": "caption:he_dieu_hanh_la", "source": "remote", "caption": {"background": {"colors": ["#287271", "#57A99A", "#B5E5D5"]}, "icon": {"data": "🤨", "type": "emoji"}, "max_lines": 1, "text": "bạn mình nhưng hệ điều hành lạ", "text_color": "#153F3D", "type": "static_content"}},
                    {"overlay_id": "caption:ai_cung_khac", "source": "remote", "caption": {"background": {"colors": ["#343A40", "#59636E", "#AAB4BE"]}, "icon": {"data": "🤡", "type": "emoji"}, "max_lines": 1, "text": "ai rồi cũng khác, riêng bạn thì lạ", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:tuong_tuong", "source": "remote", "caption": {"background": {"colors": ["#3977D5", "#78A9F5", "#D0E4FF"]}, "icon": {"data": "🤡", "type": "emoji"}, "max_lines": 1, "text": "tưởng gì, hóa ra tưởng tượng", "text_color": "#173767", "type": "static_content"}},
                    {"overlay_id": "caption:be_hong_sai", "source": "remote", "caption": {"background": {"colors": ["#F4A7C3", "#FFD1DC", "#FFF0F3"]}, "icon": {"data": "😌", "type": "emoji"}, "max_lines": 1, "text": "bé hông có sai, tại đời sai", "text_color": "#802D50", "type": "static_content"}},
                    {"overlay_id": "caption:khong_vua_long", "source": "remote", "caption": {"background": {"colors": ["#D5A64B", "#E8C979", "#FFF0BF"]}, "icon": {"data": "😌", "type": "emoji"}, "max_lines": 1, "text": "sống sao cho vừa lòng thiên hạ? thôi khỏi", "text_color": "#594015", "type": "static_content"}},
                    {"overlay_id": "caption:boc_trung_sit_rit", "source": "remote", "caption": {"background": {"colors": ["#9C27B0", "#7B1FA2"]}, "icon": {"data": "🎁", "type": "emoji"}, "max_lines": 1, "text": "Bóc trúng sít rịt", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:hen_lam_moi_xui_duoc_vay_a", "source": "remote", "caption": {"background": {"colors": ["#00BCD4", "#0097A7"]}, "icon": {"data": "😅", "type": "emoji"}, "max_lines": 1, "text": "Hên lắm mới xui được vậy á", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:giam_suc_manh_con_tuong", "source": "remote", "caption": {"background": {"colors": ["#4CAF50", "#00BCD4"]}, "icon": {"data": "🎮", "type": "emoji"}, "max_lines": 1, "text": "Giảm sức mạnh con tướng", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:phu_huynh_dung_xem", "source": "remote", "caption": {"background": {"colors": ["#FF0844", "#FFB199"]}, "icon": {"data": "🙈", "type": "emoji"}, "max_lines": 1, "text": "Phụ huynh đừng xem", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:xin_vinh_biet_cu", "source": "remote", "caption": {"background": {"colors": ["#232526", "#414345"]}, "icon": {"data": "🕯️", "type": "emoji"}, "max_lines": 1, "text": "Xin vĩnh biệt cụ", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:gzfun_1", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Não đang loading 99%... 🌀", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🌀"}, "background": {"colors": ["#3A1C71", "#D76D77"]}}},
                    {"overlay_id": "caption:gzfun_2", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đẹp nhưng hơi khùng một xíu 🤪", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🤪"}, "background": {"colors": ["#FF5F6D", "#FFC371"]}}},
                    {"overlay_id": "caption:gzfun_3", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Nghèo nhưng không bao giờ thiếu trà sữa 🧋", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🧋"}, "background": {"colors": ["#614385", "#516395"]}}},
                    {"overlay_id": "caption:gzfun_4", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Hôm nay tui xin phép vô tri 🫠", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🫠"}, "background": {"colors": ["#4CA1AF", "#C4E0E5"]}}},
                    {"overlay_id": "caption:gzfun_5", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Mắt nhắm mắt mở vẫn phải chụp Locket 😴", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "😴"}, "background": {"colors": ["#2B5876", "#4E4376"]}}},
                    {"overlay_id": "caption:gzfun_6", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Sắp giàu rồi, thiếu mỗi tiền thôi 🤑", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🤑"}, "background": {"colors": ["#11998E", "#38EF7D"]}}},
                    {"overlay_id": "caption:gzfun_7", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đi học là phụ, chụp Locket là chính 📚", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "📚"}, "background": {"colors": ["#2193B0", "#6DD5ED"]}}},
                    {"overlay_id": "caption:gzfun_8", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Ủa alo, ai mượn đẹp dữ vậy? 💅", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💅"}, "background": {"colors": ["#CC2B5E", "#753A88"]}}},
                    {"overlay_id": "caption:gzfun_9", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Pin điện thoại 1%, pin xã hội 0% 🪫", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🪫"}, "background": {"colors": ["#200122", "#6F0000"]}}},
                    {"overlay_id": "caption:gzfun_10", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Ngủ nướng là một bộ môn nghệ thuật 🛏️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🛏️"}, "background": {"colors": ["#4568DC", "#B06AB3"]}}},
                    {"overlay_id": "caption:gzfun_11", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đang diet nhưng thấy đồ ăn ngon quá 🍗", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🍗"}, "background": {"colors": ["#F12711", "#F5AF19"]}}},
                    {"overlay_id": "caption:gzfun_12", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Tóc đẹp, mặt xinh, mỗi tội ví mỏng 👛", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "👛"}, "background": {"colors": ["#C94B4B", "#4B134F"]}}},
                    {"overlay_id": "caption:gzfun_13", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Hơi quạu nhưng cho trà sữa là hết 😤🧋", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "😤"}, "background": {"colors": ["#FF4B1F", "#FF9068"]}}},
                    {"overlay_id": "caption:gzfun_14", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Chụp đại một tấm mà vẫn cuốn 📸", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "📸"}, "background": {"colors": ["#141E30", "#243B55"]}}},
                    {"overlay_id": "caption:gzfun_15", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đời cho gì thì ăn nấy, trừ hành 🍜", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🍜"}, "background": {"colors": ["#56AB2F", "#A8E063"]}}},
                    {"overlay_id": "caption:gzfun_16", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Chủ nhật sao trôi nhanh như người yêu cũ ⏳", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "⏳"}, "background": {"colors": ["#373B44", "#4286F4"]}}},
                    {"overlay_id": "caption:gzfun_17", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Tình trạng hiện tại: Thèm ngủ & thèm tiền 💤💵", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💤"}, "background": {"colors": ["#0F2027", "#203A43"]}}},
                    {"overlay_id": "caption:gzfun_18", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Cười lên cho đời bớt vô tri 😄✨", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "😄"}, "background": {"colors": ["#F7971E", "#FFD200"]}}}
                ]
            },
            {
                section: "🚨 Cứu Ní, Bất Ổn & Hết Cứu",
                items: [
                    {"overlay_id": "caption:bat_on_that_su", "source": "remote", "caption": {"background": {"colors": ["#636363", "#A2AB58"]}, "icon": {"data": "🫠", "type": "emoji"}, "max_lines": 1, "text": "Bất ổn thật sự", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:nay_la_het_cuu", "source": "remote", "caption": {"background": {"colors": ["#607D8B", "#455A64"]}, "icon": {"data": "❌", "type": "emoji"}, "max_lines": 1, "text": "Này là hết cứu", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:het_cuu_thiet", "source": "remote", "caption": {"background": {"colors": ["#B8C9E8", "#D5D5F0", "#E9CDE0"]}, "icon": {"data": "🫠", "type": "emoji"}, "max_lines": 1, "text": "hết cứu thiệt chứ", "text_color": "#454660", "type": "static_content"}},
                    {"overlay_id": "caption:toi_cong_chuyen", "source": "remote", "caption": {"background": {"colors": ["#F2B5A7", "#F6D1B5", "#E9C2D5"]}, "icon": {"data": "💀", "type": "emoji"}, "max_lines": 1, "text": "tới công chuyện nữa rồi", "text_color": "#634044", "type": "static_content"}},
                    {"overlay_id": "caption:toang_that_roi", "source": "remote", "caption": {"background": {"colors": ["#F44336", "#B71C1C"]}, "icon": {"data": "🐉", "type": "emoji"}, "max_lines": 1, "text": "Toang thật rồi", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:toi_roi_toi_roi", "source": "remote", "caption": {"background": {"colors": ["#F7253E", "#FF6B35", "#FFC857"]}, "icon": {"data": "❗", "type": "emoji"}, "max_lines": 1, "text": "Tới rồi tới rồi", "text_color": "#58151B", "type": "static_content"}},
                    {"overlay_id": "caption:goi_xong_lun", "source": "remote", "caption": {"background": {"colors": ["#F3B6AF", "#F6D2C2", "#EAC8D9"]}, "icon": {"data": "😭", "type": "emoji"}, "max_lines": 1, "text": "gòi xong lun á", "text_color": "#6A4549", "type": "static_content"}},
                    {"overlay_id": "caption:xiu_ngang", "source": "remote", "caption": {"background": {"colors": ["#C0B7E5", "#D8D0F0", "#EACDE2"]}, "icon": {"data": "💀", "type": "emoji"}, "max_lines": 1, "text": "xĩu ngang xĩu dọc", "text_color": "#504567", "type": "static_content"}},
                    {"overlay_id": "caption:guc_nga", "source": "remote", "caption": {"background": {"colors": ["#3A1C71", "#D76D77"]}, "icon": {"data": "📉", "type": "emoji"}, "max_lines": 1, "text": "Gục ngã", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:bat_luc", "source": "remote", "caption": {"background": {"colors": ["#2C3E50", "#3498DB"]}, "icon": {"data": "🏳️", "type": "emoji"}, "max_lines": 1, "text": "Bất lực", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:rot_nuoc_mat", "source": "remote", "caption": {"background": {"colors": ["#1CB5E0", "#000046"]}, "icon": {"data": "😭", "type": "emoji"}, "max_lines": 1, "text": "Rớt nước mắt", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:tien_dinh", "source": "remote", "caption": {"background": {"colors": ["#C33764", "#1D2671"]}, "icon": {"data": "🌪️", "type": "emoji"}, "max_lines": 1, "text": "Tiền đình", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:nao_bao_tri", "source": "remote", "caption": {"background": {"colors": ["#B8E0D2", "#D8EAD8", "#C9D9F0"]}, "icon": {"data": "🧠", "type": "emoji"}, "max_lines": 1, "text": "não đang bảo trì", "text_color": "#35564F", "type": "static_content"}},
                    {"overlay_id": "caption:nan_nhan", "source": "remote", "caption": {"background": {"colors": ["#F3C7D9", "#F6D9D0", "#E5CFF0"]}, "icon": {"data": "🥹", "type": "emoji"}, "max_lines": 1, "text": "tui là nạn nhân", "text_color": "#70495D", "type": "static_content"}},
                    {"overlay_id": "caption:ai_cuu_tui", "source": "remote", "caption": {"background": {"colors": ["#F0B6B6", "#F5D0C3", "#E8C6DE"]}, "icon": {"data": "🆘", "type": "emoji"}, "max_lines": 1, "text": "òi ai cứu tui", "text_color": "#6A4248", "type": "static_content"}},
                    {"overlay_id": "caption:hong_be_oi", "source": "remote", "caption": {"background": {"colors": ["#58C9A5", "#A4E6C8", "#E0F7D9"]}, "icon": {"data": "🥹", "type": "emoji"}, "max_lines": 1, "text": "hong bé ơi", "text_color": "#205844", "type": "static_content"}},
                    {"overlay_id": "caption:khum_biet_nua", "source": "remote", "caption": {"background": {"colors": ["#5367C5", "#8F9FE8", "#D5D8FF"]}, "icon": {"data": "🫠", "type": "emoji"}, "max_lines": 1, "text": "khum có bíc nữa", "text_color": "#29346F", "type": "static_content"}},
                    {"overlay_id": "caption:cai_deo_ma", "source": "remote", "caption": {"background": {"colors": ["#FF6B6B", "#FF8E53", "#FFD166"]}, "icon": {"data": "🤬", "type": "emoji"}, "max_lines": 1, "text": "cái đéo má ??", "text_color": "#542323", "type": "static_content"}},
                    {"overlay_id": "caption:cai_gi_vay_troi", "source": "remote", "caption": {"background": {"colors": ["#FF512F", "#FF8C42", "#FFD166"]}, "icon": {"data": "❗", "type": "emoji"}, "max_lines": 1, "text": "Cái gì vậy trời", "text_color": "#672016", "type": "static_content"}},
                    {"overlay_id": "caption:khong_the_tin_noi", "source": "remote", "caption": {"background": {"colors": ["#3867FF", "#725CFF", "#B9A5FF"]}, "icon": {"data": "❓", "type": "emoji"}, "max_lines": 1, "text": "Không thể tin nổi", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:vl_m_oi", "source": "remote", "caption": {"background": {"colors": ["#20212D", "#51566D", "#A8B4C9"]}, "icon": {"data": "😳", "type": "emoji"}, "max_lines": 1, "text": "vl m ơi?", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:ua_alo", "source": "remote", "caption": {"background": {"colors": ["#FFB347", "#FFD166", "#FFF0A8"]}, "icon": {"data": "🐱", "type": "emoji"}, "max_lines": 1, "text": "Ủa alo❓", "text_color": "#654018", "type": "static_content"}},
                    {"overlay_id": "caption:alo_gi_da", "source": "remote", "caption": {"background": {"colors": ["#00A896", "#55CDB5", "#B8F0D8"]}, "icon": {"data": "😭", "type": "emoji"}, "max_lines": 1, "text": "Ủa alo, gì dạ?", "text_color": "#104B45", "type": "static_content"}},
                    {"overlay_id": "caption:ho", "source": "remote", "caption": {"background": {"colors": ["#E63946", "#F07167", "#FFB4A2"]}, "icon": {"data": "🤨", "type": "emoji"}, "max_lines": 1, "text": "hỏ?", "text_color": "#681D2A", "type": "static_content"}},
                    {"overlay_id": "caption:noi_chuyen_met", "source": "remote", "caption": {"background": {"colors": ["#6D597A", "#9A789D", "#D5B8D2"]}, "icon": {"data": "🫠", "type": "emoji"}, "max_lines": 1, "text": "nói chuyện nghe mắc mệt", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:het_noi_noi", "source": "remote", "caption": {"background": {"colors": ["#52734D", "#86A873", "#D5E6A8"]}, "icon": {"data": "🙄", "type": "emoji"}, "max_lines": 1, "text": "đúng là hết nói nổi", "text_color": "#263D27", "type": "static_content"}},
                    {"overlay_id": "caption:chan_bo_may_di", "source": "remote", "caption": {"background": {"colors": ["#6A0572", "#AB1745", "#FF7B54"]}, "icon": {"data": "🙄", "type": "emoji"}, "max_lines": 1, "text": "Chan bố mày đi", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:lai_phai_lo", "source": "remote", "caption": {"background": {"colors": ["#70C1B3", "#B7E4A8", "#F9F7A8"]}, "icon": {"data": "🫠", "type": "emoji"}, "max_lines": 1, "text": "lại phải lọ", "text_color": "#294B42", "type": "static_content"}},
                    {"overlay_id": "caption:tuyet_doi_khong_nghe", "source": "remote", "caption": {"background": {"colors": ["#FF416C", "#FF4B2B"]}, "icon": {"data": "🙉", "type": "emoji"}, "max_lines": 1, "text": "Tuyệt đối không nghe", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:khong_thay_khong_nghe", "source": "remote", "caption": {"background": {"colors": ["#C4D9CB", "#E5E6D0", "#F3D9C5"]}, "icon": {"data": "🙈", "type": "emoji"}, "max_lines": 1, "text": "không biết, không thấy, không nghe", "text_color": "#425348", "type": "static_content"}},
                    {"overlay_id": "caption:noi_it_lo", "source": "remote", "caption": {"background": {"colors": ["#145A64", "#398A8C", "#B8E0D2"]}, "icon": {"data": "🤫", "type": "emoji"}, "max_lines": 1, "text": "nói ít thôi, lộ hết bây giờ", "text_color": "#12383D", "type": "static_content"}},
                    {"overlay_id": "caption:nguoi_im_lang_gap_nguoi_hay_noi", "source": "remote", "caption": {"background": {"colors": ["#232526", "#414345", "#6C7A89", "#B0BEC5"]}, "icon": {"data": "🤐", "type": "emoji"}, "max_lines": 1, "text": "Người im lặng gặp người hay nói", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:sec2_16", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Ní ơi, cứu ní! 🆘🚨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🆘🚨"}, "background": {"colors": ["#ED213A", "#93291E"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec7_2", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Ét ô ét! 🚨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🚨"}, "background": {"colors": ["#FF0844", "#FFB199"]}}},
                    {"overlay_id": "caption:sec7_3", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Hết cứu 💀", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🪦"}, "background": {"colors": ["#232526", "#000000"]}}},
                    {"overlay_id": "caption:sec7_4", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Cứu được thì cứu 🚑", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🩹"}, "background": {"colors": ["#EB3349", "#F45C43"]}}},
                    {"overlay_id": "caption:sec7_5", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Kiếp nạn thứ 82 🧘‍♂️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🪷"}, "background": {"colors": ["#E65C00", "#F9D423"]}}},
                    {"overlay_id": "caption:sec7_8", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Gì vậy trời? ⚡️", "text_color": "#000000", "icon": {"type": "emoji", "data": "⚡️"}, "background": {"colors": ["#FFE259", "#FFA751"]}}},
                    {"overlay_id": "caption:sec7_9", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Cái quái gì vậy? ❓", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🤔"}, "background": {"colors": ["#485563", "#29323c"]}}},
                    {"overlay_id": "caption:sec7_10", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Chịu luôn á 🤦‍♀️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🫠"}, "background": {"colors": ["#3E5151", "#DECBA4"]}}},
                    {"overlay_id": "caption:sec7_11", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Em chịu, em chịu thật 🏳️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🏳️"}, "background": {"colors": ["#757F9A", "#D7DDE8"]}}},
                    {"overlay_id": "caption:sec7_15", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Nín! 🤫", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🤐"}, "background": {"colors": ["#E53935", "#E35D5B"]}}},
                    {"overlay_id": "caption:sec7_16", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Ní ơi, cứu ní khẩn cấp! 🆘🚨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🆘🚨"}, "background": {"colors": ["#ED213A", "#93291E"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec7_17", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Ét ô ét khẩn cấp ngay bây giờ! 🚨🚑", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🚨🚑"}, "background": {"colors": ["#FF0844", "#FFB199"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec7_18", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Hết cứu nổi ca này rồi vĩnh biệt 💀🪦", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💀🪦"}, "background": {"colors": ["#232526", "#000000"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec7_19", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Cứu được thì cứu không thì thôi 🩹🚑", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🩹🚑"}, "background": {"colors": ["#EB3349", "#F45C43"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec7_20", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Kiếp nạn thứ 82 của cuộc đời 🧘‍♂️🪷", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🧘‍♂️🪷"}, "background": {"colors": ["#E65C00", "#F9D423"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec7_21", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Ủa alo ai đó gọi cấp cứu giùm 📞📱", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "📞📱"}, "background": {"colors": ["#59C173", "#a17fe0"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec7_22", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Chịu luôn á không biết nói gì luôn 🤦‍♀️🫠", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🤦‍♀️🫠"}, "background": {"colors": ["#3E5151", "#DECBA4"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec7_24", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Nín ngay và luôn cấm cãi! 🤫🤐", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🤫🤐"}, "background": {"colors": ["#E53935", "#E35D5B"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec7_26", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Xui xẻo bay đi may mắn bay lại 🍀🧧", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🍀🧧"}, "background": {"colors": ["#11998E", "#38EF7D"]}, "border": {"color": "#FFFFFF", "width": 1.5}}}
                ]
            },
            {
                section: "🥀 Suy, Buồn & Dỗi Nhẹ",
                items: [
                    {"overlay_id": "caption:overthinking_vai_chuong", "source": "remote", "caption": {"background": {"colors": ["#2C3E50", "#4CA1AF"]}, "icon": {"data": "🤯", "type": "emoji"}, "max_lines": 1, "text": "Overthinking vai chưởng", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:tram_cam_nhe", "source": "remote", "caption": {"background": {"colors": ["#1F1C2C", "#928DAB"]}, "icon": {"data": "🫠", "type": "emoji"}, "max_lines": 1, "text": "Trầm cảm nhẹ", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:khong_cam_xuc", "source": "remote", "caption": {"background": {"colors": ["#434343", "#000000"]}, "icon": {"data": "🗿", "type": "emoji"}, "max_lines": 1, "text": "Không cảm xúc", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:mieng_cuoi_long_khong", "source": "remote", "caption": {"background": {"colors": ["#526A82", "#8CA6B8", "#D5E3E8"]}, "icon": {"data": "🙂", "type": "emoji"}, "max_lines": 1, "text": "miệng cười nhưng lòng thì không", "text_color": "#233746", "type": "static_content"}},
                    {"overlay_id": "caption:hom_nay_toi_buon", "source": "remote", "caption": {"background": {"colors": ["#141E30", "#243B55"]}, "icon": {"data": "🥀", "type": "emoji"}, "max_lines": 1, "text": "hôm nay tôi buồn", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:dem_nay_noi_buon", "source": "remote", "caption": {"background": {"colors": ["#283B66", "#526C9E", "#A9C1D9"]}, "icon": {"data": "🌙", "type": "emoji"}, "max_lines": 1, "text": "đêm nay ai ôm nỗi buồn", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:em_on_ap_luc", "source": "remote", "caption": {"background": {"colors": ["#FFB26B", "#FFD08A", "#FFF0B5"]}, "icon": {"data": "🥲", "type": "emoji"}, "max_lines": 1, "text": "em ổn, ổn áp lực", "text_color": "#70401F", "type": "static_content"}},
                    {"overlay_id": "caption:mot_minh", "source": "remote", "caption": {"background": {"colors": ["#AEB8D1", "#C7C7DF", "#DED0E0"]}, "icon": {"data": "🫂", "type": "emoji"}, "max_lines": 1, "text": "thôi thì mình lại một mình", "text_color": "#45475F", "type": "static_content"}},
                    {"overlay_id": "caption:song_gio_phu_doi_trai", "source": "remote", "caption": {"background": {"colors": ["#3A1C71", "#D76D77"]}, "icon": {"data": "🌪️", "type": "emoji"}, "max_lines": 1, "text": "Sóng gió phủ đời trai", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:thuong_nguoi_khong_thuong", "source": "remote", "caption": {"background": {"colors": ["#C8A6C4", "#D9B9D0", "#E7C8D6"]}, "icon": {"data": "💔", "type": "emoji"}, "max_lines": 1, "text": "thương người không thương mình", "text_color": "#5D3F59", "type": "static_content"}},
                    {"overlay_id": "caption:tu_da_tinh", "source": "remote", "caption": {"background": {"colors": ["#52658F", "#9A8FBF", "#F2B6B8"]}, "icon": {"data": "🫠", "type": "emoji"}, "max_lines": 1, "text": "lại tự mình đa tình", "text_color": "#373653", "type": "static_content"}},
                    {"overlay_id": "caption:khong_du_tot", "source": "remote", "caption": {"background": {"colors": ["#AFC6D8", "#C8D5E2", "#E0D1DE"]}, "icon": {"data": "🌧️", "type": "emoji"}, "max_lines": 1, "text": "chắc tại mình không đủ tốt", "text_color": "#455467", "type": "static_content"}},
                    {"overlay_id": "caption:hy_vong_that_vong", "source": "remote", "caption": {"background": {"colors": ["#8E354A", "#C45D69", "#F0B6A8"]}, "icon": {"data": "🥀", "type": "emoji"}, "max_lines": 1, "text": "một chút hy vọng, một đống thất vọng", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:het_duyen_het_thuong", "source": "remote", "caption": {"background": {"colors": ["#334E68", "#627D98", "#BCCCDC"]}, "icon": {"data": "💭", "type": "emoji"}, "max_lines": 1, "text": "hết duyên hay hết thương?", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:nguoi_vui_nho", "source": "remote", "caption": {"background": {"colors": ["#455A64", "#78909C", "#CFD8DC"]}, "icon": {"data": "🩶", "type": "emoji"}, "max_lines": 1, "text": "người vui có nhớ người buồn không", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:da_xem_chua_rep", "source": "remote", "caption": {"background": {"colors": ["#2979FF", "#64B5F6", "#BBDEFB"]}, "icon": {"data": "📱", "type": "emoji"}, "max_lines": 1, "text": "đã xem, chưa rep, đã đau", "text_color": "#15345C", "type": "static_content"}},
                    {"overlay_id": "caption:dung_im_lang", "source": "remote", "caption": {"background": {"colors": ["#FF8FA3", "#FFB3C6", "#FFE0E9"]}, "icon": {"data": "🥺", "type": "emoji"}, "max_lines": 1, "text": "đừng im lặng với em mà", "text_color": "#812D49", "type": "static_content"}},
                    {"overlay_id": "caption:nho_thi_nho", "source": "remote", "caption": {"background": {"colors": ["#E5A642", "#F4CB78", "#FFF0C2"]}, "icon": {"data": "🙂", "type": "emoji"}, "max_lines": 1, "text": "nhớ thì nhớ, quay lại thì thôi", "text_color": "#633F13", "type": "static_content"}},
                    {"overlay_id": "caption:em_hong_doi", "source": "remote", "caption": {"background": {"colors": ["#65A30D", "#A3C957", "#E2F0B0"]}, "icon": {"data": "🥲", "type": "emoji"}, "max_lines": 1, "text": "em hong có dỗi, em chỉ buồn", "text_color": "#2F4712", "type": "static_content"}},
                    {"overlay_id": "caption:doi_roi", "source": "remote", "caption": {"background": {"colors": ["#FF5F6D", "#FFC371"]}, "icon": {"data": "😤", "type": "emoji"}, "max_lines": 1, "text": "Dỗi rồi", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:dung_choc_be", "source": "remote", "caption": {"background": {"colors": ["#F1BDD0", "#F8DCE5", "#E8D1F2"]}, "icon": {"data": "🥺", "type": "emoji"}, "max_lines": 1, "text": "thui mừ đừng có chọc bé", "text_color": "#70475D", "type": "static_content"}},
                    {"overlay_id": "caption:dung_lam_be_quao", "source": "remote", "caption": {"background": {"colors": ["#FF8A5B", "#FFB36B", "#FFE3A3"]}, "icon": {"data": "😾", "type": "emoji"}, "max_lines": 1, "text": "đừng có làm bé quạo", "text_color": "#71351F", "type": "static_content"}},
                    {"overlay_id": "caption:xin_lui_duoc_chua", "source": "remote", "caption": {"background": {"colors": ["#F6D365", "#FDA085"]}, "icon": {"data": "🥺", "type": "emoji"}, "max_lines": 1, "text": "Xin lũi được chưa", "text_color": "#000000", "type": "static_content"}},
                    {"overlay_id": "caption:biet_roi_kho", "source": "remote", "caption": {"background": {"colors": ["#FF7A59", "#FFAD73", "#FFE0A3"]}, "icon": {"data": "🥲", "type": "emoji"}, "max_lines": 1, "text": "bíc gòi khổ lém", "text_color": "#71351F", "type": "static_content"}},
                    {"overlay_id": "caption:noi_het_bi_mat_thi_co_yeu_hong", "source": "remote", "caption": {"background": {"colors": ["#D8B4E2", "#EAC7D8", "#C4D7F2"]}, "icon": {"data": "🤫", "type": "emoji"}, "max_lines": 1, "text": "Nói hết bí mật thì có yêu hong", "text_color": "#55415F", "type": "static_content"}},
                    {"overlay_id": "caption:sec2_17", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Gwenchana ding ding ding 🥲🎶", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🥲🎶"}, "background": {"colors": ["#536976", "#292E49"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec7_12", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Gwenchana 🥲", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🥲"}, "background": {"colors": ["#536976", "#292E49"]}}},
                    {"overlay_id": "caption:sec7_13", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Xin lỗi được chưa? 🥺", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🥺"}, "background": {"colors": ["#834D9B", "#D04ED6"]}}},
                    {"overlay_id": "caption:sec7_14", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Rồi ai khóc? 🥲", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💧"}, "background": {"colors": ["#2193B0", "#6DD5ED"]}}},
                    {"overlay_id": "caption:sec7_23", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Xin lỗi được chưa tha cho em đi? 🥺👉👈", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🥺👉👈"}, "background": {"colors": ["#834D9B", "#D04ED6"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec7_25", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Tự nhiên cái trầm cảm ngang xương 🧎‍♀️🖤", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🧎‍♀️🖤"}, "background": {"colors": ["#2C3E50", "#000000"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec9_6", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đang suy tình giữa màn đêm vắng 🥀🌧️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🥀🌧️"}, "background": {"colors": ["#2C3E50", "#4CA1AF"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec9_7", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Overthinking lúc nửa đêm 🧠🌀", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🧠🌀"}, "background": {"colors": ["#8E2DE2", "#4A00E0"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec9_16", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Một thoáng nhớ nhung người cũ 🍂🥀", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🍂🥀"}, "background": {"colors": ["#536976", "#292E49"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec14_5", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đang dỗi không thèm nói chuyện 😾😤", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "😾😤"}, "background": {"colors": ["#FF416C", "#FF4B2B"]}, "border": {"color": "#FFFFFF", "width": 1.5}}}
                ]
            },
            {
                section: "💼 Deadline, Công Việc & Tiền Bạc",
                items: [
                    {"overlay_id": "caption:deadline_ruot", "source": "remote", "caption": {"background": {"colors": ["#ED213A", "#93291E"]}, "icon": {"data": "🔥", "type": "emoji"}, "max_lines": 1, "text": "Deadline dí tụt quần", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:doi_tru_deadline", "source": "remote", "caption": {"background": {"colors": ["#F0D1A4", "#F5E2BD", "#D5D9EF"]}, "icon": {"data": "📚", "type": "emoji"}, "max_lines": 1, "text": "đời cho gì nhận nấy, trừ deadline", "text_color": "#5B4A35", "type": "static_content"}},
                    {"overlay_id": "caption:di_lam_vi_dam_me", "source": "remote", "caption": {"background": {"colors": ["#FDC830", "#F37335"]}, "icon": {"data": "🤡", "type": "emoji"}, "max_lines": 1, "text": "Đi làm vì đam mê", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:ca_o_ran_doc", "source": "remote", "caption": {"background": {"colors": ["#0F2027", "#1B5E20", "#66BB6A"]}, "icon": {"data": "🐍", "type": "emoji"}, "max_lines": 1, "text": "Cả ổ rắn độc", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:nghien_cuu_khoa_hoc", "source": "remote", "caption": {"background": {"colors": ["#0F2027", "#2C5364"]}, "icon": {"data": "☕", "type": "emoji"}, "max_lines": 1, "text": "Cần nạp cafein gấp", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:tien_dau_ma_tieu", "source": "remote", "caption": {"background": {"colors": ["#11998E", "#38EF7D"]}, "icon": {"data": "💸", "type": "emoji"}, "max_lines": 1, "text": "Tiền đâu mà tiêu", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:luc_nao_co_tien_thi_moi_di_a", "source": "remote", "caption": {"background": {"colors": ["#0F2027", "#203A43", "#2C5364"]}, "icon": {"data": "💸", "type": "emoji"}, "max_lines": 1, "text": "Lúc nào có tiền thì mới đi á", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:doc_so_tai_khoan", "source": "remote", "caption": {"background": {"colors": ["#1E90FF", "#00D4FF"]}, "icon": {"data": "💳", "type": "emoji"}, "max_lines": 1, "text": "đọc số tài khoản", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:co_tien_lam_phien_thien_ha", "source": "remote", "caption": {"background": {"colors": ["#BFA06A", "#E8D5AD", "#F6EBDD"]}, "icon": {"data": "💰", "type": "emoji"}, "max_lines": 1, "text": "Có tiền làm phiền thiên hạ", "text_color": "#493824", "type": "static_content"}},
                    {"overlay_id": "caption:co_tien_noi_tiep", "source": "remote", "caption": {"background": {"colors": ["#075E54", "#16A085", "#B7E4C7"]}, "icon": {"data": "💸", "type": "emoji"}, "max_lines": 1, "text": "có tiền thì nói chuyện tiếp", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:doc_lap_tai_chinh", "source": "remote", "caption": {"background": {"colors": ["#B8C8B3", "#D9DFC5", "#EAD9B7"]}, "icon": {"data": "💰", "type": "emoji"}, "max_lines": 1, "text": "độc lập tài chính, độc thân tình cảm", "text_color": "#405340", "type": "static_content"}},
                    {"overlay_id": "caption:cu_tu_tu_khoai_se_nhu", "source": "remote", "caption": {"background": {"colors": ["#56AB2F", "#A8E063"]}, "icon": {"data": "🥔", "type": "emoji"}, "max_lines": 1, "text": "Cứ từ từ khoai sẽ nhừ", "text_color": "#000000E6", "type": "static_content"}},
                    {"overlay_id": "caption:kiem_tra_nhan_pham", "source": "remote", "caption": {"background": {"colors": ["#654EA3", "#EAAFC8"]}, "icon": {"data": "🎲", "type": "emoji"}, "max_lines": 1, "text": "Kiểm tra nhân phẩm", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:sec5_1", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Nhiệm vụ hệ thống 🎯", "text_color": "#000000", "icon": {"type": "emoji", "data": "👾"}, "background": {"colors": ["#00F2FE", "#4FACFE"]}}},
                    {"overlay_id": "caption:sec5_2", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đi làm công ty không, em xin cho? 💼", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🏢"}, "background": {"colors": ["#2980B9", "#2C3E50"]}}},
                    {"overlay_id": "caption:sec5_3", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "+1 máy bị deadline dí 🏃‍♂️💨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🔥"}, "background": {"colors": ["#FF416C", "#FF4B2B"]}}},
                    {"overlay_id": "caption:sec5_4", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đọc số tài khoản đi 💳", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "💸"}, "background": {"colors": ["#FFE259", "#FFA751"]}}},
                    {"overlay_id": "caption:sec5_6", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Dịch cabin 🎙️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎧"}, "background": {"colors": ["#654EA3", "#EAAFC8"]}}},
                    {"overlay_id": "caption:sec5_7", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Cảnh báo có hát 🎤", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "⚠️"}, "background": {"colors": ["#F3904F", "#3B4371"]}}},
                    {"overlay_id": "caption:sec5_8", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Tôi là nạn nhân của… 🫠", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🩹"}, "background": {"colors": ["#5C258D", "#4389A2"]}}},
                    {"overlay_id": "caption:sec5_9", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Giảm sức mạnh con tướng này giúp em ⚔️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🛡️"}, "background": {"colors": ["#8E0E00", "#1F1C18"]}}},
                    {"overlay_id": "caption:sec5_10", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "+1 máy bị deadline dí sát nút 🏃‍♂️🔥", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🏃‍♂️🔥"}, "background": {"colors": ["#FF416C", "#FF4B2B"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec5_12", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Tôi là nạn nhân của tư bản 🫠🩹", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🫠🩹"}, "background": {"colors": ["#5C258D", "#4389A2"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec5_13", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Hết tiền rồi cứu với mẹ ơi 💸🆘", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💸🆘"}, "background": {"colors": ["#FF416C", "#FF4B2B"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec5_14", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Nhiệm vụ hệ thống hôm nay hoàn thành 🎯👾", "text_color": "#000000", "icon": {"type": "emoji", "data": "🎯👾"}, "background": {"colors": ["#00F2FE", "#4FACFE"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec5_15", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Dịch cabin mệt mỏi rã rời 🎧🎙️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎧🎙️"}, "background": {"colors": ["#654EA3", "#EAAFC8"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec5_17", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Thứ 2 là ngày đầu tuần mệt xỉu 😴📅", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "😴📅"}, "background": {"colors": ["#4B6CB7", "#182848"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec5_18", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Sắp được tan làm về nhà ngủ ⏰🏃", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "⏰🏃"}, "background": {"colors": ["#11998E", "#38EF7D"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec5_19", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Uống cốc cà phê lấy lại linh hồn ☕️⚡️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "☕️⚡️"}, "background": {"colors": ["#4B3832", "#854442"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec5_20", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Xin sếp cho em nghỉ phép 1 ngày 🏖️🧘‍♂️", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🏖️🧘‍♂️"}, "background": {"colors": ["#F6D365", "#FDA085"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec13_2", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Deadline dí chạy không kịp 🏃‍♂️💨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🔥"}, "background": {"colors": ["#FF416C", "#FF4B2B"]}}},
                    {"overlay_id": "caption:sec13_3", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Hết tiền rồi 💸", "text_color": "#000000", "icon": {"type": "emoji", "data": "💸"}, "background": {"colors": ["#56AB2F", "#A8E063"]}}}
                ]
            },
            {
                section: "☕ Daily, Ăn Uống & Thú Cưng",
                items: [
                    {"overlay_id": "caption:good_morning", "source": "remote", "daily_start_hour": 5, "daily_end_hour": 10, "caption": {"background": {"colors": ["#EF7402", "#EABF0F"]}, "icon": {"data": "☀️", "type": "emoji"}, "max_lines": 1, "text": "Good morning", "text_color": "#FFFFFFE5", "type": "static_content"}},
                    {"overlay_id": "caption:ngay_moi_vui_ve", "source": "remote", "caption": {"background": {"colors": ["#FFB703", "#FFD166", "#FFF0A8"]}, "icon": {"data": "☀️", "type": "emoji"}, "max_lines": 1, "text": "Ngày mới vui vẻ", "text_color": "#69420A", "type": "static_content"}},
                    {"overlay_id": "caption:coffee_time", "source": "remote", "caption": {"background": {"colors": ["#4E342E", "#8D6E63"]}, "icon": {"data": "☕", "type": "emoji"}, "max_lines": 1, "text": "Coffee Time!", "localized_text": {"en": "Coffee Time!", "vn": "Giờ uống cà phê!"}, "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:matcha_latte", "source": "remote", "caption": {"background": {"colors": ["#C8E6C9", "#A5D6A7", "#81C784"]}, "icon": {"data": "🍃", "type": "emoji"}, "max_lines": 1, "text": "Matcha Latte 🍵", "text_color": "#1B5E20E6", "type": "static_content"}},
                    {"overlay_id": "caption:mixue_time", "source": "remote", "caption": {"background": {"colors": ["#FFF9C4", "#F8BBD0"]}, "icon": {"data": "🍦", "type": "emoji"}, "max_lines": 1, "text": "Mixue Time!", "localized_text": {"en": "Mixue Time!", "vn": "Giờ Mixue!"}, "text_color": "#000000E6", "type": "static_content"}},
                    {"overlay_id": "caption:tien_mua_tra_sua", "source": "remote", "caption": {"background": {"colors": ["#D7B77D", "#EAD6AA", "#F5E7CC"]}, "icon": {"data": "🧋", "type": "emoji"}, "max_lines": 1, "text": "tiền không mua được tất cả, nhưng mua được trà sữa", "text_color": "#5D472B", "type": "static_content"}},
                    {"overlay_id": "caption:an_com_chua", "source": "remote", "caption": {"background": {"colors": ["#FF9800", "#F57C00"]}, "icon": {"data": "🍽️", "type": "emoji"}, "max_lines": 1, "text": "Ăn cơm chưa?", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:dinner_time", "source": "remote", "caption": {"background": {"colors": ["#FFCCBC", "#FF8A80"]}, "icon": {"data": "🍽️", "type": "emoji"}, "max_lines": 1, "text": "Dinner Time!", "localized_text": {"en": "Dinner Time!", "vn": "Giờ ăn tối!"}, "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:di_choi_khong", "source": "remote", "caption": {"background": {"colors": ["#E91E63", "#C2185B"]}, "icon": {"data": "✈️", "type": "emoji"}, "max_lines": 1, "text": "Đi chơi không?", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:party_time", "source": "remote", "caption": {"background": {"colors": ["#5EFFF5", "#FCFF57"]}, "icon": {"data": "🪩", "type": "emoji"}, "max_lines": 1, "text": "Party Time!", "text_color": "#000000E6", "type": "static_content"}},
                    {"overlay_id": "caption:tuyet_voi_uong_nao", "source": "remote", "caption": {"background": {"colors": ["#F0C58E", "#F5D9A9", "#EBC6B8"]}, "icon": {"data": "🥂", "type": "emoji"}, "max_lines": 1, "text": "tuyệt vời, uống nào!", "text_color": "#65462D", "type": "static_content"}},
                    {"overlay_id": "caption:shopping_time", "source": "remote", "caption": {"background": {"colors": ["#B3E5FC", "#FFFFFF"]}, "icon": {"data": "🛍️", "type": "emoji"}, "max_lines": 1, "text": "Shopping Time!", "localized_text": {"en": "Shopping Time!", "vn": "Giờ mua sắm!"}, "text_color": "#000000E6", "type": "static_content"}},
                    {"overlay_id": "caption:locket_time", "source": "remote", "caption": {"background": {"colors": ["#ECEFF1", "#B3E5FC"]}, "icon": {"data": "📷", "type": "emoji"}, "max_lines": 1, "text": "Locket Time!", "text_color": "#000000E6", "type": "static_content"}},
                    {"overlay_id": "caption:ootd", "source": "remote", "caption": {"background": {"colors": ["#FFFFFF", "#DBDBDB"]}, "icon": {"data": "🕶", "type": "emoji"}, "max_lines": 1, "text": "OOTD", "text_color": "#101010E6", "type": "static_content"}},
                    {"overlay_id": "caption:graduation_day", "source": "remote", "caption": {"background": {"colors": ["#1A237E", "#283593"]}, "icon": {"data": "🎓", "type": "emoji"}, "max_lines": 1, "text": "Happy Graduation Day!", "localized_text": {"en": "Happy Graduation Day!", "vn": "Chúc mừng tốt nghiệp!"}, "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:cam_lanh", "source": "remote", "caption": {"background": {"colors": ["#2193B0", "#6DD5ED"]}, "icon": {"data": "🤧", "type": "emoji"}, "max_lines": 1, "text": "Cảm lạnh", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:sec14_1", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Sen ơi mua pate cho boss mau 🐱🐟", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🐱🐟"}, "background": {"colors": ["#FF9A9E", "#FECFEF"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec14_2", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Boss mèo quyền lực vô đối 🐈👑", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🐈👑"}, "background": {"colors": ["#FFE259", "#FFA751"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec14_3", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Chó ngoan không sủa bậy 🐶🦴", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🐶🦴"}, "background": {"colors": ["#A8FF78", "#78FFD6"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec14_6", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Bánh mì bơ sữa ngọt ngào 🥐🥛", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🥐🥛"}, "background": {"colors": ["#F6D365", "#FDA085"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec14_7", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Thỏ con ngơ ngác đáng yêu 🐰🥕", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🐰🥕"}, "background": {"colors": ["#FFAAA6", "#FF85A2"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec14_8", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Làm cốc trà sữa 70% đường 30% đá 🧋✨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🧋✨"}, "background": {"colors": ["#D39D38", "#67B26F"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec14_9", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Hôm nay ăn gì cả thế giới ơi? 🍜🤤", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🍜🤤"}, "background": {"colors": ["#FF8008", "#FFC837"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec14_10", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Gà rán giòn rụm béo ngậy 🍗🍟", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🍗🍟"}, "background": {"colors": ["#E65C00", "#F9D423"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec14_11", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Nướng thịt xèo xèo cùng đồng bọn 🥩🍻", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🥩🍻"}, "background": {"colors": ["#ED213A", "#93291E"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec14_12", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Ăn xong rồi lại muốn ăn tiếp 🍕😋", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🍕😋"}, "background": {"colors": ["#FF9966", "#FF5E62"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec14_13", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Giảm cân là chuyện của ngày mai 🍰🍩", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🍰🍩"}, "background": {"colors": ["#FF758C", "#FF7EB3"]}, "border": {"color": "#FFFFFF", "width": 1.5}}}
                ]
            },
            {
                section: "🌙 Chill, Đêm Muộn & Chữa Lành",
                items: [
                    {"overlay_id": "caption:cinema_time", "source": "remote", "caption": {"background": {"colors": ["#1A237E", "#455A64"]}, "icon": {"data": "🎬", "type": "emoji"}, "max_lines": 1, "text": "Cinema Time!", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:tuyet_doi_dien_anh", "source": "remote", "caption": {"background": {"colors": ["#455A64", "#263238"]}, "icon": {"data": "📷", "type": "emoji"}, "max_lines": 1, "text": "Tuyệt đối điện ảnh", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:qua_la_dien_anh", "source": "remote", "caption": {"background": {"colors": ["#26A69A", "#00897B"]}, "icon": {"data": "📷", "type": "emoji"}, "max_lines": 1, "text": "Quá là điện ảnh", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:chilling_time", "source": "remote", "caption": {"background": {"colors": ["#E1BEE7", "#F8BBD0"]}, "icon": {"data": "🌴", "type": "emoji"}, "max_lines": 1, "text": "Chilling Time!", "localized_text": {"en": "Chilling Time!", "vn": "Giờ thư giãn!"}, "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:hoi_chieu_troi_mua", "source": "remote", "caption": {"background": {"colors": ["#546E7A", "#263238"]}, "icon": {"data": "🌧️", "type": "emoji"}, "max_lines": 1, "text": "Hồi chiều trời mưa...", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:rainy_day", "source": "remote", "caption": {"background": {"colors": ["#6D4C41", "#8D6E63", "#BCAAA4"]}, "icon": {"data": "☕", "type": "emoji"}, "max_lines": 1, "text": "Rainy Day ☕🌧️", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:bau_troi_da_ly_huong", "source": "remote", "caption": {"background": {"colors": ["#B8A1D9", "#D8C6E8", "#A9B8E8"]}, "icon": {"data": "🌌", "type": "emoji"}, "max_lines": 1, "text": "nhìn bầu trời màu dạ lý hương", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:night_vibes", "source": "remote", "caption": {"background": {"colors": ["#B993D6", "#8CA6DB", "#C9B1FF"]}, "icon": {"data": "🪐", "type": "emoji"}, "max_lines": 1, "text": "Night Vibes 🌌", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:2am_thoughts", "source": "remote", "caption": {"background": {"colors": ["#0F2027", "#203A43", "#2C5364"]}, "icon": {"data": "💭", "type": "emoji"}, "max_lines": 1, "text": "2:00 AM Thoughts 🌙", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:goodnight", "source": "remote", "daily_start_hour": 19.5, "daily_end_hour": 24, "caption": {"background": {"colors": ["#370C6F", "#575CD4"]}, "icon": {"data": "🌙", "type": "emoji"}, "max_lines": 1, "text": "Goodnight", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:ngu_ngon", "source": "remote", "caption": {"background": {"colors": ["#3F51B5", "#1A237E"]}, "icon": {"data": "🌙", "type": "emoji"}, "max_lines": 1, "text": "Ngủ ngon", "text_color": "#FFFFFFE6", "type": "static_content"}},
                    {"overlay_id": "caption:sweet_dream", "source": "remote", "caption": {"background": {"colors": ["#A1C4FD", "#C2E9FB", "#E0F7FA"]}, "icon": {"data": "☁️", "type": "emoji"}, "max_lines": 1, "text": "Sweet Dream 🧊", "text_color": "#1A237EE6", "type": "static_content"}},
                    {"overlay_id": "caption:nhiem_vu_di_ngu", "source": "remote", "caption": {"background": {"colors": ["#172554", "#334EAC", "#91A7FF"]}, "icon": {"data": "🫡", "type": "emoji"}, "max_lines": 1, "text": "nhiệm vụ hệ thống: đi ngủ", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:sec4_2", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Nếu cả đời không rực rỡ thì sao? 🌅", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🌇"}, "background": {"colors": ["#2C3E50", "#FD746C"]}}},
                    {"overlay_id": "caption:sec4_3", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Cổ điển, tôn trọng 🍷", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎩"}, "background": {"colors": ["#232526", "#414345"]}}},
                    {"overlay_id": "caption:sec4_4", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Khá niche 🎨", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🖌️"}, "background": {"colors": ["#ECE9E6", "#FFFFFF"]}}},
                    {"overlay_id": "caption:sec4_5", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Thế mà lại hay ☕️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💡"}, "background": {"colors": ["#4B3832", "#854442"]}}},
                    {"overlay_id": "caption:sec4_6", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Về kể không ai tin 🛸", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "👽"}, "background": {"colors": ["#0F2027", "#2C5364"]}}},
                    {"overlay_id": "caption:sec4_8", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Hướng nội hết phần đời còn lại 🎧", "text_color": "#E2E8F0", "icon": {"type": "emoji", "data": "🧎‍♂️"}, "background": {"colors": ["#191654", "#43C6AC"]}}},
                    {"overlay_id": "caption:sec4_9", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Suy nghĩ tích cực, đời bớt tiêu cực 🌈", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "✨"}, "background": {"colors": ["#11998E", "#38EF7D"]}}},
                    {"overlay_id": "caption:sec4_10", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Có nhiều cái chưa muốn nói đâu 🤐", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "👀"}, "background": {"colors": ["#3A1C71", "#D76D77"]}}},
                    {"overlay_id": "caption:sec9_4", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Golden Hour ✨", "text_color": "#2C1E00", "icon": {"type": "emoji", "data": "☀️"}, "background": {"colors": ["#FFE259", "#FFA751"]}}},
                    {"overlay_id": "caption:sec9_5", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "2:00 AM Thoughts miên man 🌙💭", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🌙💭"}, "background": {"colors": ["#0F2027", "#203A43"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec9_8", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Night Vibes chill chill phiêu 🌌🪐", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🌌🪐"}, "background": {"colors": ["#654EA3", "#EAAFC8"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec9_9", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Cà phê một mình ngắm mưa bay ☕️🌧️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "☕️🌧️"}, "background": {"colors": ["#4B3832", "#854442"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec9_11", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Buồn ngủ xỉu ngang không kịp ngáp 😴💤", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "😴💤"}, "background": {"colors": ["#141E30", "#243B55"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec9_12", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Về kể lại không một ai tin 🛸👽", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🛸👽"}, "background": {"colors": ["#0F2027", "#2C5364"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec9_13", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Âm nhạc là liều thuốc cho đêm dài 🎧🎼", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎧🎼"}, "background": {"colors": ["#302b63", "#24243e"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec9_14", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Bản tình ca viết dở cho em 🎸📜", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎸📜"}, "background": {"colors": ["#4B3832", "#1F1C18"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec9_15", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Thành phố lên đèn em nhớ ai? 🏙️🌃", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🏙️🌃"}, "background": {"colors": ["#283048", "#859398"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec10_1", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Chữa lành tâm hồn bình yên 🌿🍵", "text_color": "#1F3826", "icon": {"type": "emoji", "data": "🌿🍵"}, "background": {"colors": ["#D4E7C5", "#99BC85"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec10_2", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Tâm bất biến giữa dòng đời vạn biến 🧘‍♂️✨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🧘‍♂️✨"}, "background": {"colors": ["#11998E", "#38EF7D"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec10_3", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Sống chậm lại, yêu thương nhiều hơn 🌻🍃", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🌻🍃"}, "background": {"colors": ["#56AB2F", "#A8E063"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec10_4", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Uống miếng trà, ngắm mây trôi ☕️☁️", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "☕️☁️"}, "background": {"colors": ["#ECE9E6", "#FFFFFF"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec10_5", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Một ngày bình yên không muộn phiền 🪴🫧", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🪴🫧"}, "background": {"colors": ["#A1C4FD", "#C2E9FB"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec10_7", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Thế mà lại hay ho phết 💡☕️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💡☕️"}, "background": {"colors": ["#4B3832", "#854442"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec10_9", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Biết ơn mỗi sớm mai thức dậy 🌅🙏", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🌅🙏"}, "background": {"colors": ["#F6D365", "#FDA085"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec10_10", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Thả trôi mọi muộn phiền âu lo 🍃🌊", "text_color": "#002B49", "icon": {"type": "emoji", "data": "🍃🌊"}, "background": {"colors": ["#00C9FF", "#92FE9D"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec10_11", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Tìm lại chính mình giữa bộn bề 🧭🧘‍♀️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🧭🧘‍♀️"}, "background": {"colors": ["#654EA3", "#EAAFC8"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec10_12", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Cứ an yên rồi mọi chuyện sẽ qua 🕊️🤍", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🕊️🤍"}, "background": {"colors": ["#E0EAFC", "#CFDEF3"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec13_4", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Buồn ngủ xỉu 😴", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🌙"}, "background": {"colors": ["#141E30", "#243B55"]}}}
                ]
            },
            {
                section: "💎 Luxury VIP & ⚡ Cyberpunk",
                items: [
                    {"overlay_id": "caption:sec11_1", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "BILLIONAIRE MINDSET 👑", "text_color": "#2C1E00", "icon": {"type": "emoji", "data": "🏆"}, "background": {"colors": ["#FFE259", "#FFA751"]}}},
                    {"overlay_id": "caption:sec11_2", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "BLACK CARD MEMBER 💳", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💎"}, "background": {"colors": ["#141E30", "#243B55"]}, "border": {"color": "#C0C0C0", "width": 1.5}}},
                    {"overlay_id": "caption:sec11_3", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "EMERALD GLOW ✨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "✨"}, "background": {"colors": ["#11998E", "#38EF7D"]}}},
                    {"overlay_id": "caption:sec11_4", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "OOTD VIP 🕶", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🕶"}, "background": {"colors": ["#232526", "#414345"]}}},
                    {"overlay_id": "caption:sec11_5", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Rich Kid phố cổ chánh hiệu 👑💎", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "👑💎"}, "background": {"colors": ["#FFE259", "#FFA751"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec11_6", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Billionaire Mindset đỉnh cao 🏆💰", "text_color": "#2C1E00", "icon": {"type": "emoji", "data": "🏆💰"}, "background": {"colors": ["#FFE259", "#FFA751"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec11_7", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Black Card Member quyền lực VIP 💳✨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💳✨"}, "background": {"colors": ["#141E30", "#243B55"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec11_8", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Emerald Glow quyền quý sang chảnh ✨💎", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "✨💎"}, "background": {"colors": ["#11998E", "#38EF7D"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec11_9", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Đọc số tài khoản đi em chuyển khoản 💸💳", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "💸💳"}, "background": {"colors": ["#FFE259", "#FFA751"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec11_10", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "OOTD VIP chảnh chọe quý phái 🕶👔", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🕶👔"}, "background": {"colors": ["#232526", "#414345"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec11_11", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Bảo bối của nhà tài phiệt 🏰👑", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🏰👑"}, "background": {"colors": ["#F9D423", "#FF4E50"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec11_12", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Rolex sáng loáng trên cổ tay ⌚️✨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "⌚️✨"}, "background": {"colors": ["#BA8B02", "#181818"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec11_13", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Siêu xe lướt gió đại lộ 🏎️💨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🏎️💨"}, "background": {"colors": ["#D31027", "#EA384D"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec11_14", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Không có gì ngoài tiền và điều kiện 💵🍾", "text_color": "#2C1E00", "icon": {"type": "emoji", "data": "💵🍾"}, "background": {"colors": ["#F7971E", "#FFD200"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec12_1", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "CYBERPUNK 2077 ⚡️", "text_color": "#000000", "icon": {"type": "emoji", "data": "⚡️"}, "background": {"colors": ["#00F2FE", "#4FACFE"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec12_2", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "SYSTEM OVERLOAD 👾", "text_color": "#00FF66", "icon": {"type": "emoji", "data": "🕹️"}, "background": {"colors": ["#051907", "#0D3212"]}, "border": {"color": "#00FF66", "width": 1.5}}},
                    {"overlay_id": "caption:sec12_3", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "RETRO WAVE 📼", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🪩"}, "background": {"colors": ["#FF007F", "#7928CA"]}}},
                    {"overlay_id": "caption:sec12_4", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "TOXIC VIBES ☣️", "text_color": "#000000", "icon": {"type": "emoji", "data": "🧪"}, "background": {"colors": ["#76B852", "#8DC26F"]}}},
                    {"overlay_id": "caption:sec12_5", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "CYBERPUNK 2077 tương lai ⚡️🕹️", "text_color": "#000000", "icon": {"type": "emoji", "data": "⚡️🕹️"}, "background": {"colors": ["#00F2FE", "#4FACFE"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec12_6", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "SYSTEM OVERLOAD quá tải 👾💾", "text_color": "#00FF66", "icon": {"type": "emoji", "data": "👾💾"}, "background": {"colors": ["#051907", "#0D3212"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec12_7", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "RETRO WAVE thập niên 80 📼🪩", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "📼🪩"}, "background": {"colors": ["#FF007F", "#7928CA"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec12_8", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "TOXIC VIBES phát sáng neon ☣️🧪", "text_color": "#000000", "icon": {"type": "emoji", "data": "☣️🧪"}, "background": {"colors": ["#76B852", "#8DC26F"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec12_9", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Hacker mũ trắng ngầu lòi 💻🕶️", "text_color": "#00F2FE", "icon": {"type": "emoji", "data": "💻🕶️"}, "background": {"colors": ["#000428", "#004e92"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec12_10", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "AI Robot thời đại 4.0 🤖🦾", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🤖🦾"}, "background": {"colors": ["#302b63", "#24243e"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec12_11", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "GLITCH MATRIX lỗi không gian 🌐🔌", "text_color": "#000000", "icon": {"type": "emoji", "data": "🌐🔌"}, "background": {"colors": ["#000000", "#00FF87"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec12_12", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Vaporwave hoàng hôn tím lịm 🌅🌴", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🌅🌴"}, "background": {"colors": ["#E0C3FC", "#8EC5FC"]}, "border": {"color": "#FFFFFF", "width": 1.5}}}
                ]
            },
            {
                section: "🎉 Lễ Hội, 4 Mùa & Thời Tiết",
                items: [
                    {"overlay_id": "caption:halloween_2026", "source": "remote", "caption": {"background": {"colors": ["#150804", "#C8540D"]}, "icon": {"data": "🎃", "type": "emoji"}, "max_lines": 1, "text": "Halloween", "localized_text": {"en": "Halloween", "vn": "Halloween"}, "text_color": "#FFB182", "type": "static_content"}},
                    {"overlay_id": "caption:autumn_2026", "source": "remote", "caption": {"background": {"colors": ["#FFE0A0", "#F6A53A"]}, "icon": {"data": "🍂", "type": "emoji"}, "max_lines": 1, "text": "Xin chào Mùa Thu", "localized_text": {"en": "Xin chào Mùa Thu", "vn": "Xin chào Mùa Thu"}, "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:christmas_eve_2026", "source": "remote", "caption": {"background": {"colors": ["#2FA85F", "#176B3A"]}, "icon": {"data": "🕯️", "type": "emoji"}, "max_lines": 1, "text": "Giáng sinh an lành", "localized_text": {"en": "Giáng sinh an lành", "vn": "Giáng sinh an lành"}, "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:christmas_day_2026", "source": "remote", "caption": {"background": {"colors": ["#E53935", "#A81818"]}, "icon": {"data": "🎄", "type": "emoji"}, "max_lines": 1, "text": "Giáng sinh an lành", "localized_text": {"en": "Giáng sinh an lành", "vn": "Giáng sinh an lành"}, "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:new_years_eve_2026", "source": "remote", "caption": {"background": {"colors": ["#FFC64B", "#FFEDBF"]}, "icon": {"data": "🥂", "type": "emoji"}, "max_lines": 1, "text": "Xin chào 2027!", "localized_text": {"en": "Xin chào 2027!", "vn": "Xin chào 2027!"}, "text_color": "#643F00", "type": "static_content"}},
                    {"overlay_id": "caption:new_years_day_2027", "source": "remote", "caption": {"background": {"colors": ["#3B00EC", "#823FFF"]}, "icon": {"data": "💫", "type": "emoji"}, "max_lines": 1, "text": "Xin chào 2027!", "localized_text": {"en": "Xin chào 2027!", "vn": "Xin chào 2027!"}, "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:new_years_day_2027_alternate", "source": "remote", "caption": {"background": {"colors": ["#FF0062", "#FF783F"]}, "max_lines": 1, "text": "2027", "text_color": "#FFFFFF", "type": "static_content"}},
                    {"overlay_id": "caption:sec3_1", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Mùa xuân hoa nở dịu dàng 🌸✨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🌸✨"}, "background": {"colors": ["#FF9A9E", "#FECFEF"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_2", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Tết đến xuân về rộn ràng 🧧🧨", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🧧🧨"}, "background": {"colors": ["#D31027", "#EA384D"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_3", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Hoa đào nở đón tết sang 🌸🌺", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🌸🌺"}, "background": {"colors": ["#FFAAA6", "#FF85A2"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_4", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Mưa xuân lất phất đầu năm 🌱🌧️", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🌱🌧️"}, "background": {"colors": ["#A1C4FD", "#C2E9FB"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_5", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Vạn sự như ý phát tài 💰🧧", "text_color": "#2C1E00", "icon": {"type": "emoji", "data": "💰🧧"}, "background": {"colors": ["#FFE259", "#FFA751"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_6", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Mùa hè rực rỡ nắng vàng ☀️🏖️", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "☀️🏖️"}, "background": {"colors": ["#F6D365", "#FDA085"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_7", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Vitamin Sea đi biển thôi 🌊🐬", "text_color": "#002B49", "icon": {"type": "emoji", "data": "🌊🐬"}, "background": {"colors": ["#00C9FF", "#92FE9D"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_8", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Trốn nóng ngày hè oi ả 🍉🍦", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🍉🍦"}, "background": {"colors": ["#43E97B", "#38F9D7"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_9", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Kem lạnh xua tan oi bức 🍧🍨", "text_color": "#0B2545", "icon": {"type": "emoji", "data": "🍧🍨"}, "background": {"colors": ["#89F7FE", "#66A6FF"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_10", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Hoàng hôn mùa hạ rực rỡ 🌅🍹", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🌅🍹"}, "background": {"colors": ["#FA709A", "#FEE140"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_11", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Mùa thu lá bay lãng mạn 🍂☕️", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🍂☕️"}, "background": {"colors": ["#E65C00", "#F9D423"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_12", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Thu Hà Nội hương hoa sữa 🌾🌼", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🌾🌼"}, "background": {"colors": ["#D39D38", "#67B26F"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_13", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Gió thu se lạnh qua từng phố 🍁🧥", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🍁🧥"}, "background": {"colors": ["#BA5370", "#F4E2D8"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_14", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Cà phê ấm ngày thu vắng ☕️🍂", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "☕️🍂"}, "background": {"colors": ["#4B3832", "#854442"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_15", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Trăng tròn thu rằm tỏa sáng 🌕🏮", "text_color": "#2C1E00", "icon": {"type": "emoji", "data": "🌕🏮"}, "background": {"colors": ["#F7971E", "#FFD200"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_16", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Mùa đông lạnh giá đắp chăn ❄️🧣", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "❄️🧣"}, "background": {"colors": ["#3a7bd5", "#3a6073"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_17", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Giáng sinh an lành ấm áp 🎄🎅", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎄🎅"}, "background": {"colors": ["#11998E", "#38EF7D"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_18", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Tuyết rơi trắng xóa bầu trời ⛄️🌨️", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "⛄️🌨️"}, "background": {"colors": ["#E0EAFC", "#CFDEF3"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_19", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Cần một cái ôm mùa đông 🫂🔥", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🫂🔥"}, "background": {"colors": ["#FF758C", "#FF7EB3"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_20", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Nồi lẩu ấm cúng đêm đông 🍲🥘", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🍲🥘"}, "background": {"colors": ["#EB3349", "#F45C43"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_21", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Hôm nay trời đổ cơn mưa rào 🌧️💧", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🌧️💧"}, "background": {"colors": ["#2C3E50", "#4CA1AF"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_22", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Cầu vồng sau cơn mưa tan 🌈🌤️", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🌈🌤️"}, "background": {"colors": ["#FA709A", "#FEE140"]}, "border": {"color": "#FFFFFF", "width": 1.5}}},
                    {"overlay_id": "caption:sec3_23", "source": "remote", "caption": {"type": "static_content", "max_lines": 1, "text": "Nắng sớm mai ngập tràn phòng ☀️🪟", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "☀️🪟"}, "background": {"colors": ["#FFE259", "#FFA751"]}, "border": {"color": "#FFFFFF", "width": 1.5}}}
                ]
            }
        ]),
        overlay_status_captions: JSON.stringify([
            {"background": {"colors": ["#A18CD1", "#FBC2EB"]}, "icon": {"data": "🫧", "type": "emoji"}, "max_lines": 1, "text": "Vô tri nhẹ nhàng", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#FF9A9E", "#FECFEF"]}, "icon": {"data": "🌸", "type": "emoji"}, "max_lines": 1, "text": "Trộm vía xinh xỉu", "text_color": "#1A1A1A"},
            {"background": {"colors": ["#11998E", "#38EF7D"]}, "icon": {"data": "🌿", "type": "emoji"}, "max_lines": 1, "text": "Đang đi healing", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#DA22FF", "#9733EE"]}, "icon": {"data": "🎬", "type": "emoji"}, "max_lines": 1, "text": "Main Character", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#F6D365", "#FDA085"]}, "icon": {"data": "🍊", "type": "emoji"}, "max_lines": 1, "text": "Capybara chill", "text_color": "#1A1A1A"},
            {"background": {"colors": ["#56AB2F", "#A8E063"]}, "icon": {"data": "🍵", "type": "emoji"}, "max_lines": 1, "text": "Matcha Latte đi", "text_color": "#1A1A1A"},
            {"background": {"colors": ["#000000", "#434343"]}, "icon": {"data": "🖤", "type": "emoji"}, "max_lines": 1, "text": "Lowkey chất lượng", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#232526", "#414345"]}, "icon": {"data": "📱", "type": "emoji"}, "max_lines": 1, "text": "Lướt Threads chill", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#F7971E", "#FFD200"]}, "icon": {"data": "✨", "type": "emoji"}, "max_lines": 1, "text": "Đang bận tỏa sáng", "text_color": "#1A1A1A"},
            {"background": {"colors": ["#00C9FF", "#92FE9D"]}, "icon": {"data": "💎", "type": "emoji"}, "max_lines": 1, "text": "Flex nhẹ một chút", "text_color": "#1A1A1A"},
            {"background": {"colors": ["#4776E6", "#8E54E9"]}, "icon": {"data": "🪐", "type": "emoji"}, "max_lines": 1, "text": "Tín hiệu vũ trụ", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#FF4E50", "#F9D423"]}, "icon": {"data": "💍", "type": "emoji"}, "max_lines": 1, "text": "Em là ngoại lệ", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#EE0979", "#FF6A00"]}, "icon": {"data": "💘", "type": "emoji"}, "max_lines": 1, "text": "Đang bận iu nhau", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#FC466B", "#3F5EFB"]}, "icon": {"data": "❤️", "type": "emoji"}, "max_lines": 1, "text": "Nạp vitamin người yêu", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#CB2D3E", "#EF473A"]}, "icon": {"data": "🚩", "type": "emoji"}, "max_lines": 1, "text": "Đánh dấu chủ quyền", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#F857A6", "#FF5858"]}, "icon": {"data": "💯", "type": "emoji"}, "max_lines": 1, "text": "10 điểm không có nhưng", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#3A1C71", "#D76D77"]}, "icon": {"data": "🌀", "type": "emoji"}, "max_lines": 1, "text": "Não đang loading", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#200122", "#6F0000"]}, "icon": {"data": "🪫", "type": "emoji"}, "max_lines": 1, "text": "Pin xã hội 0%", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#11998E", "#38EF7D"]}, "icon": {"data": "🤑", "type": "emoji"}, "max_lines": 1, "text": "Sắp giàu thiếu tiền", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#2193B0", "#6DD5ED"]}, "icon": {"data": "📸", "type": "emoji"}, "max_lines": 1, "text": "Đi học chụp Locket", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#614385", "#516395"]}, "icon": {"data": "🧋", "type": "emoji"}, "max_lines": 1, "text": "Thèm trà sữa quá", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#FF4B1F", "#FF9068"]}, "icon": {"data": "😤", "type": "emoji"}, "max_lines": 1, "text": "Hơi quạu chút xíu", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#1D976C", "#93F9B9"]}, "icon": {"data": "😉", "type": "emoji"}, "max_lines": 1, "text": "Độc thân vui tính", "text_color": "#1A1A1A"},
            {"background": {"colors": ["#FF512F", "#DD2476"]}, "icon": {"data": "😳", "type": "emoji"}, "max_lines": 1, "text": "Đứng hình 5 giây", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#FC466B", "#3F5EFB"]}, "icon": {"data": "💅✨", "type": "emoji"}, "max_lines": 1, "text": "Đang Slay", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#FF416C", "#FF4B2B"]}, "icon": {"data": "🏃‍♂️💨", "type": "emoji"}, "max_lines": 1, "text": "Deadline dí", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#00F2FE", "#4FACFE"]}, "icon": {"data": "⚡️", "type": "emoji"}, "max_lines": 1, "text": "Cyberpunk", "text_color": "#000000"},
            {"background": {"colors": ["#FFE259", "#FFA751"]}, "icon": {"data": "👑", "type": "emoji"}, "max_lines": 1, "text": "Rich Kid", "text_color": "#1A1A1A"},
            {"background": {"colors": ["#FF5349", "#EB0C00"]}, "icon": {"data": "❤️🔥", "type": "emoji"}, "max_lines": 1, "text": "Nhớ người yêu", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#FFAAA6", "#FF85A2"]}, "icon": {"data": "🌸", "type": "emoji"}, "max_lines": 1, "text": "Em bé", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#0F2027", "#203A43"]}, "icon": {"data": "🌙", "type": "emoji"}, "max_lines": 1, "text": "2:00 AM", "text_color": "#FFFFFF"},
            {"background": {"colors": ["#56AB2F", "#A8E063"]}, "icon": {"data": "💸", "type": "emoji"}, "max_lines": 1, "text": "Hết tiền", "text_color": "#000000"},
            {"text": "Cái loại trốc tru", "text_color": "#0B2545", "icon": {"type": "emoji", "data": "🐃💨"}, "background": {"colors": ["#89F7FE", "#66A6FF"]}, "max_lines": 1},
            {"text": "Đỉnh nóc kịch trần", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🚀🔥"}, "background": {"colors": ["#FF416C", "#8A2387"]}, "max_lines": 1},
            {"text": "Đúng nhận sai cãi", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🍉🔮"}, "background": {"colors": ["#A8FF78", "#78FFD6"]}, "max_lines": 1},
            {"text": "Cứu ní ní ơi", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🆘🚨"}, "background": {"colors": ["#ED213A", "#93291E"]}, "max_lines": 1},
            {"text": "Mai đẹt ti ni", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🫶💖"}, "background": {"colors": ["#FF758C", "#FF7EB3"]}, "max_lines": 1},
            {"text": "Ăn nói xà lơ", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🤡🎪"}, "background": {"colors": ["#8A2387", "#E94057"]}, "max_lines": 1},
            {"text": "Mãi mận mãi keo", "text_color": "#2C1E00", "icon": {"type": "emoji", "data": "🥭✨"}, "background": {"colors": ["#F7971E", "#FFD200"]}, "max_lines": 1},
            {"text": "Hay ra dẻ quá à", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🙄😒"}, "background": {"colors": ["#F857A6", "#FF5858"]}, "max_lines": 1},
            {"text": "Bất ngờ chưa bà già", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎉👵"}, "background": {"colors": ["#F953C6", "#B91D73"]}, "max_lines": 1},
            {"text": "Gwenchana", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🥲🎶"}, "background": {"colors": ["#536976", "#292E49"]}, "max_lines": 1},
            {"text": "À lôi noọng ơi", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "⛰️🎸"}, "background": {"colors": ["#134E5E", "#71B280"]}, "max_lines": 1},
            {"text": "Thân chưa mà giỡn", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🤨✋"}, "background": {"colors": ["#BA8B02", "#181818"]}, "max_lines": 1},
            {"text": "Hông bé ơi", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🙅‍♀️🚫"}, "background": {"colors": ["#FF416C", "#FF4B2B"]}, "max_lines": 1},
            {"text": "Còn đúng cái nịt", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💸🎋"}, "background": {"colors": ["#56AB2F", "#A8E063"]}, "max_lines": 1},
            {"text": "Keo lì tái châu", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🧋💅"}, "background": {"colors": ["#D39D38", "#67B26F"]}, "max_lines": 1},
            {"text": "Tuyệt đối điện ảnh", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎬🎞️"}, "background": {"colors": ["#141E30", "#243B55"]}, "max_lines": 1},
            {"text": "Mùa xuân nở hoa", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🌸🌱"}, "background": {"colors": ["#FF9A9E", "#FECFEF"]}, "max_lines": 1},
            {"text": "Tết đến rộn ràng", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🧧🧨"}, "background": {"colors": ["#D31027", "#EA384D"]}, "max_lines": 1},
            {"text": "Mùa hè rực rỡ", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "☀️🏖️"}, "background": {"colors": ["#F6D365", "#FDA085"]}, "max_lines": 1},
            {"text": "Vitamin Sea đi biển", "text_color": "#002B49", "icon": {"type": "emoji", "data": "🌊🐬"}, "background": {"colors": ["#00C9FF", "#92FE9D"]}, "max_lines": 1},
            {"text": "Mùa thu lá bay", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🍂☕️"}, "background": {"colors": ["#E65C00", "#F9D423"]}, "max_lines": 1},
            {"text": "Gió thu se lạnh", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🍁🧥"}, "background": {"colors": ["#BA5370", "#F4E2D8"]}, "max_lines": 1},
            {"text": "Mùa đông lạnh giá", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "❄️🧣"}, "background": {"colors": ["#3a7bd5", "#3a6073"]}, "max_lines": 1},
            {"text": "Giáng sinh an lành", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎄🎅"}, "background": {"colors": ["#11998E", "#38EF7D"]}, "max_lines": 1},
            {"text": "Trời đổ cơn mưa", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🌧️💧"}, "background": {"colors": ["#2C3E50", "#4CA1AF"]}, "max_lines": 1},
            {"text": "Cầu vồng sau mưa", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🌈🌤️"}, "background": {"colors": ["#FA709A", "#FEE140"]}, "max_lines": 1},
            {"text": "Ngoan xinh yêu", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎀🧸"}, "background": {"colors": ["#FF9A9E", "#FECFEF"]}, "max_lines": 1},
            {"text": "Em bé của anh", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "❤️🥰"}, "background": {"colors": ["#FF5349", "#EB0C00"]}, "max_lines": 1},
            {"text": "Xinh gái phát điên", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💅👸"}, "background": {"colors": ["#FF0844", "#FFB199"]}, "max_lines": 1},
            {"text": "Đẹp trai số 1", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "😎✨"}, "background": {"colors": ["#F9D423", "#FF4E50"]}, "max_lines": 1},
            {"text": "Bắt đền đó nha", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🥺👉👈"}, "background": {"colors": ["#FFAAA6", "#FF85A2"]}, "max_lines": 1},
            {"text": "Yêu em 3000", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🌹✨"}, "background": {"colors": ["#ED213A", "#93291E"]}, "max_lines": 1},
            {"text": "Hôn một cái nà", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💋😘"}, "background": {"colors": ["#F857A6", "#FF5858"]}, "max_lines": 1},
            {"text": "Vợ gọi về ăn cơm", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🍲🏃"}, "background": {"colors": ["#FF8008", "#FFC837"]}, "max_lines": 1},
            {"text": "Trùm trường mầm non", "text_color": "#4A0E2E", "icon": {"type": "emoji", "data": "🍼👑"}, "background": {"colors": ["#FFAAA6", "#FF85A2"]}, "max_lines": 1},
            {"text": "Chỉ yêu mình em", "text_color": "#2C1E00", "icon": {"type": "emoji", "data": "💍💐"}, "background": {"colors": ["#FFE259", "#FFA751"]}, "max_lines": 1},
            {"text": "2:00 AM Thoughts", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🌙💭"}, "background": {"colors": ["#0F2027", "#203A43"]}, "max_lines": 1},
            {"text": "Đang suy tình", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🥀🌧️"}, "background": {"colors": ["#2C3E50", "#4CA1AF"]}, "max_lines": 1},
            {"text": "Overthinking xỉu", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🧠🌀"}, "background": {"colors": ["#8E2DE2", "#4A00E0"]}, "max_lines": 1},
            {"text": "Chữa lành tâm hồn", "text_color": "#1F3826", "icon": {"type": "emoji", "data": "🌿🍵"}, "background": {"colors": ["#D4E7C5", "#99BC85"]}, "max_lines": 1},
            {"text": "Tâm bất biến", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🧘‍♀️✨"}, "background": {"colors": ["#11998E", "#38EF7D"]}, "max_lines": 1},
            {"text": "Sống chậm lại thôi", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "🌻🍃"}, "background": {"colors": ["#56AB2F", "#A8E063"]}, "max_lines": 1},
            {"text": "Cà phê một mình", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "☕️🌧️"}, "background": {"colors": ["#4B3832", "#854442"]}, "max_lines": 1},
            {"text": "Buồn ngủ xỉu ngang", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "😴💤"}, "background": {"colors": ["#141E30", "#243B55"]}, "max_lines": 1},
            {"text": "Hướng nội toàn tập", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🎧🧎‍♂️"}, "background": {"colors": ["#191654", "#43C6AC"]}, "max_lines": 1},
            {"text": "Deadline dí chạy té khói", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🏃‍♂️🔥"}, "background": {"colors": ["#FF416C", "#FF4B2B"]}, "max_lines": 1},
            {"text": "Nạn nhân của tư bản", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🫠🩹"}, "background": {"colors": ["#5C258D", "#4389A2"]}, "max_lines": 1},
            {"text": "Hết tiền rồi cứu", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💸🆘"}, "background": {"colors": ["#FF416C", "#FF4B2B"]}, "max_lines": 1},
            {"text": "Kiếp nạn thứ 82", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🧘‍♂️🪷"}, "background": {"colors": ["#E65C00", "#F9D423"]}, "max_lines": 1},
            {"text": "Hết cứu nổi ca này", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💀🪦"}, "background": {"colors": ["#232526", "#000000"]}, "max_lines": 1},
            {"text": "Đi làm công ty không", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💼🏢"}, "background": {"colors": ["#2980B9", "#2C3E50"]}, "max_lines": 1},
            {"text": "Thứ 2 mệt mỏi", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "😴📅"}, "background": {"colors": ["#4B6CB7", "#182848"]}, "max_lines": 1},
            {"text": "Đi chơi không rủ", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "😒🫵"}, "background": {"colors": ["#3a7bd5", "#3a6073"]}, "max_lines": 1},
            {"text": "Rich Kid phố cổ", "text_color": "#1A1A1A", "icon": {"type": "emoji", "data": "👑💎"}, "background": {"colors": ["#FFE259", "#FFA751"]}, "max_lines": 1},
            {"text": "Billionaire Mindset", "text_color": "#2C1E00", "icon": {"type": "emoji", "data": "🏆💰"}, "background": {"colors": ["#FFE259", "#FFA751"]}, "max_lines": 1},
            {"text": "Black Card Member", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "💳✨"}, "background": {"colors": ["#141E30", "#243B55"]}, "max_lines": 1},
            {"text": "Cyberpunk 2077", "text_color": "#000000", "icon": {"type": "emoji", "data": "⚡️👾"}, "background": {"colors": ["#00F2FE", "#4FACFE"]}, "max_lines": 1},
            {"text": "Retro Wave 80s", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "📼🪩"}, "background": {"colors": ["#FF007F", "#7928CA"]}, "max_lines": 1},
            {"text": "Hacker mũ trắng", "text_color": "#00F2FE", "icon": {"type": "emoji", "data": "💻🕶️"}, "background": {"colors": ["#000428", "#004e92"]}, "max_lines": 1},
            {"text": "AI Robot 4.0", "text_color": "#FFFFFF", "icon": {"type": "emoji", "data": "🤖🦾"}, "background": {"colors": ["#302b63", "#24243e"]}, "max_lines": 1}
        ])
    });

    return $done({
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify(obj)
    });
})();
