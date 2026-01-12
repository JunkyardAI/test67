// --- MODULE: WIDGETS (Widget SDK) ---
// Widgets declare intent, Rules decide if they are allowed to act
// Widgets cannot directly mutate DB or open windows without approval

window.Widgets = {
    // Internal registry
    _registry: new Map(),
    _instances: new Map(),
    _initialized: false,
    
    /**
     * Sanitize string for safe HTML output (XSS prevention)
     * @param {string} str Input string
     * @returns {string} Sanitized string
     */
    _sanitize: function(str) {
        if (!str) return '';
        if (typeof str !== 'string') return String(str);
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    },
    
    /**
     * Sanitize URL for safe attribute output
     * @param {string} url Input URL
     * @returns {string} Sanitized URL or empty string if invalid
     */
    _sanitizeUrl: function(url) {
        if (!url) return '';
        const trimmed = String(url).trim();
        // Block javascript: and data: URLs except safe data images
        if (/^javascript:/i.test(trimmed)) return '';
        if (/^data:/i.test(trimmed) && !/^data:image\/(png|jpg|jpeg|gif|svg|webp)/i.test(trimmed)) return '';
        return this._sanitize(trimmed);
    },
    
    /**
     * Sanitize CSS value (block expressions)
     * @param {string} value CSS value
     * @returns {string} Sanitized CSS value
     */
    _sanitizeCss: function(value) {
        if (!value) return '';
        const str = String(value);
        // Block expression(), url() with non-safe content, and behavior
        if (/expression\s*\(/i.test(str)) return '';
        if (/behavior\s*:/i.test(str)) return '';
        return str.replace(/[<>"']/g, '');
    },
    
    /**
     * Initialize widget system
     */
    init: async function() {
        if (this._initialized) return;
        
        this._registry.clear();
        this._instances.clear();
        
        // Load built-in widgets
        await this._loadBuiltIns();
        
        this._initialized = true;
        
        if (window.Debugger) {
            window.Debugger.log('widgets', 'Widget system initialized');
        }
    },
    
    /**
     * Load built-in widgets
     */
    _loadBuiltIns: async function() {
        await this._registerBasicWidgets();
    },

    /**
     * Register basic widget set
     */
    _registerBasicWidgets: async function() {
        // Text Widget
        this.register({
            id: 'text',
            name: 'Text',
            version: '1.0.0',
            category: 'essential',
            essential: true,
            icon: 'text_fields',
            description: 'Rich text content widget',
            permissions: ['read', 'write'],
            defaultProps: {
                content: 'Edit this text...',
                fontSize: '16px',
                fontFamily: 'Inter',
                fontWeight: 'normal',
                color: '#000000',
                textAlign: 'left',
                padding: '10px',
                margin: '0px'
            },
            onOpen: async function(instance, options) {
                window.Renderer.renderWidget(instance);
            },
            onClose: async function(instance) {
                // Cleanup if needed
            },
            actions: {
                updateContent: async function(instance, data) {
                    instance.state.content = data.content;
                    window.Renderer.updateWidget(instance);
                    return { success: true };
                },
                updateStyle: async function(instance, data) {
                    instance.state.style = { ...instance.state.style, ...data.style };
                    window.Renderer.updateWidget(instance);
                    return { success: true };
                }
            },
            render: function(instance) {
                const props = { ...this.defaultProps, ...instance.options, ...instance.state };
                const s = window.Widgets._sanitizeCss;
                return `
                    <div class="widget-text" data-widget-id="${window.Widgets._sanitize(instance.id)}" style="
                        font-size: ${s(props.fontSize)};
                        font-family: ${s(props.fontFamily)};
                        font-weight: ${s(props.fontWeight)};
                        color: ${s(props.color)};
                        text-align: ${s(props.textAlign)};
                        padding: ${s(props.padding)};
                        margin: ${s(props.margin)};
                        min-height: 20px;
                        outline: none;
                    " contenteditable="true">
                        ${window.Widgets._sanitize(props.content)}
                    </div>
                `;
            }
        });

        // Image Widget
        this.register({
            id: 'image',
            name: 'Image',
            version: '1.0.0',
            category: 'content',
            essential: false,
            icon: 'image',
            description: 'Image display widget',
            permissions: ['read', 'write'],
            defaultProps: {
                src: '',
                alt: 'Image',
                width: '100%',
                height: 'auto',
                borderRadius: '0px',
                margin: '0px'
            },
            onOpen: async function(instance, options) {
                window.Renderer.renderWidget(instance);
            },
            onClose: async function(instance) {
                // Cleanup if needed
            },
            actions: {
                updateImage: async function(instance, data) {
                    instance.state.src = data.src;
                    instance.state.alt = data.alt || instance.state.alt;
                    window.Renderer.updateWidget(instance);
                    return { success: true };
                },
                updateStyle: async function(instance, data) {
                    instance.state.style = { ...instance.state.style, ...data.style };
                    window.Renderer.updateWidget(instance);
                    return { success: true };
                }
            },
            render: function(instance) {
                const props = { ...this.defaultProps, ...instance.options, ...instance.state };
                const s = window.Widgets._sanitizeCss;
                const placeholder = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZTVlN2ViIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk5OTk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkljb248L3RleHQ+PC9zdmc+';
                const imgSrc = window.Widgets._sanitizeUrl(props.src) || placeholder;
                
                return `
                    <div class="widget-image" data-widget-id="${window.Widgets._sanitize(instance.id)}" style="
                        width: ${s(props.width)};
                        margin: ${s(props.margin)};
                    ">
                        <img src="${imgSrc}" 
                             alt="${window.Widgets._sanitize(props.alt)}" 
                             style="
                                width: 100%;
                                height: ${s(props.height)};
                                border-radius: ${s(props.borderRadius)};
                                object-fit: cover;
                             "
                             draggable="false" />
                    </div>
                `;
            }
        });

        // Button Widget
        this.register({
            id: 'button',
            name: 'Button',
            version: '1.0.0',
            category: 'content',
            essential: false,
            icon: 'smart_button',
            description: 'Interactive button widget',
            permissions: ['read', 'write'],
            defaultProps: {
                text: 'Click Me',
                backgroundColor: '#3b82f6',
                color: '#ffffff',
                fontSize: '16px',
                fontWeight: '500',
                padding: '12px 24px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'center',
                margin: '0px',
                href: '#'
            },
            onOpen: async function(instance, options) {
                window.Renderer.renderWidget(instance);
            },
            onClose: async function(instance) {
                // Cleanup if needed
            },
            actions: {
                updateText: async function(instance, data) {
                    instance.state.text = data.text;
                    window.Renderer.updateWidget(instance);
                    return { success: true };
                },
                updateStyle: async function(instance, data) {
                    instance.state.style = { ...instance.state.style, ...data.style };
                    window.Renderer.updateWidget(instance);
                    return { success: true };
                }
            },
            render: function(instance) {
                const props = { ...this.defaultProps, ...instance.options, ...instance.state };
                const s = window.Widgets._sanitizeCss;
                const san = window.Widgets._sanitize;
                return `
                    <div class="widget-button" data-widget-id="${san(instance.id)}" style="
                        margin: ${s(props.margin)};
                        display: inline-block;
                    ">
                        <button style="
                            background-color: ${s(props.backgroundColor)};
                            color: ${s(props.color)};
                            font-size: ${s(props.fontSize)};
                            font-weight: ${s(props.fontWeight)};
                            padding: ${s(props.padding)};
                            border-radius: ${s(props.borderRadius)};
                            border: ${s(props.border)};
                            cursor: ${s(props.cursor)};
                            text-align: ${s(props.textAlign)};
                            font-family: 'Inter', sans-serif;
                            transition: all 0.2s ease;
                        " onclick="event.preventDefault(); window.Widgets.execute('${san(instance.id)}', 'onClick', {})">
                            ${san(props.text)}
                        </button>
                    </div>
                `;
            }
        });

        // Container Widget
        this.register({
            id: 'container',
            name: 'Container',
            version: '1.0.0',
            category: 'essential',
            essential: true,
            icon: 'view_quilt',
            description: 'Layout container widget',
            permissions: ['read', 'write'],
            defaultProps: {
                backgroundColor: 'transparent',
                padding: '20px',
                margin: '0px',
                borderRadius: '0px',
                border: 'none',
                display: 'block',
                flexDirection: 'column',
                alignItems: 'stretch',
                justifyContent: 'flex-start',
                gap: '0px',
                minHeight: '100px'
            },
            onOpen: async function(instance, options) {
                window.Renderer.renderWidget(instance);
            },
            onClose: async function(instance) {
                // Cleanup if needed
            },
            actions: {
                updateStyle: async function(instance, data) {
                    instance.state.style = { ...instance.state.style, ...data.style };
                    window.Renderer.updateWidget(instance);
                    return { success: true };
                },
                addChild: async function(instance, data) {
                    if (!instance.state.children) instance.state.children = [];
                    instance.state.children.push(data.childId);
                    window.Renderer.updateWidget(instance);
                    return { success: true };
                }
            },
            render: function(instance) {
                const props = { ...this.defaultProps, ...instance.options, ...instance.state };
                const s = window.Widgets._sanitizeCss;
                const san = window.Widgets._sanitize;
                return `
                    <div class="widget-container" data-widget-id="${san(instance.id)}" style="
                        background-color: ${s(props.backgroundColor)};
                        padding: ${s(props.padding)};
                        margin: ${s(props.margin)};
                        border-radius: ${s(props.borderRadius)};
                        border: ${s(props.border)};
                        display: ${s(props.display)};
                        flex-direction: ${s(props.flexDirection)};
                        align-items: ${s(props.alignItems)};
                        justify-content: ${s(props.justifyContent)};
                        gap: ${s(props.gap)};
                        min-height: ${s(props.minHeight)};
                        position: relative;
                    ">
                        <div class="container-dropzone" style="
                            position: absolute;
                            inset: 0;
                            border: 2px dashed transparent;
                            border-radius: ${s(props.borderRadius)};
                            transition: border-color 0.2s ease;
                        " ondragover="this.style.borderColor='#3b82f6'" ondragleave="this.style.borderColor='transparent'">
                        </div>
                        <div class="container-content" style="position: relative; z-index: 1;">
                            <!-- Child widgets will be rendered here -->
                        </div>
                    </div>
                `;
            }
        });

        // Form Widget
        this.register({
            id: 'form',
            name: 'Form',
            version: '1.0.0',
            category: 'content',
            essential: false,
            icon: 'contact_form',
            description: 'Contact form widget',
            permissions: ['read', 'write'],
            defaultProps: {
                title: 'Contact Us',
                fields: [
                    { type: 'text', name: 'name', label: 'Name', required: true },
                    { type: 'email', name: 'email', label: 'Email', required: true },
                    { type: 'textarea', name: 'message', label: 'Message', required: true }
                ],
                submitText: 'Send Message',
                backgroundColor: '#f9fafb',
                padding: '20px',
                borderRadius: '8px',
                border: '1px solid #e5e7eb',
                margin: '0px'
            },
            onOpen: async function(instance, options) {
                window.Renderer.renderWidget(instance);
            },
            onClose: async function(instance) {
                // Cleanup if needed
            },
            actions: {
                updateFields: async function(instance, data) {
                    instance.state.fields = data.fields;
                    window.Renderer.updateWidget(instance);
                    return { success: true };
                },
                submit: async function(instance, data) {
                    // Handle form submission
                    if (window.Debugger) {
                        window.Debugger.log('form', 'Form submitted', { data });
                    }
                    return { success: true, message: 'Form submitted successfully' };
                }
            },
            render: function(instance) {
                const props = { ...this.defaultProps, ...instance.options, ...instance.state };
                const s = window.Widgets._sanitizeCss;
                const san = window.Widgets._sanitize;
                
                const renderField = (field) => {
                    const fieldType = san(field.type || 'text');
                    const fieldName = san(field.name || '');
                    const fieldLabel = san(field.label || '');
                    switch(field.type) {
                        case 'textarea':
                            return `
                                <div style="margin-bottom: 15px;">
                                    <label style="display: block; margin-bottom: 5px; font-weight: 500; color: #374151;">${fieldLabel}${field.required ? ' *' : ''}</label>
                                    <textarea name="${fieldName}" style="
                                        width: 100%;
                                        padding: 8px 12px;
                                        border: 1px solid #d1d5db;
                                        border-radius: 4px;
                                        font-family: 'Inter', sans-serif;
                                        resize: vertical;
                                        min-height: 80px;
                                    " ${field.required ? 'required' : ''}></textarea>
                                </div>
                            `;
                        default:
                            return `
                                <div style="margin-bottom: 15px;">
                                    <label style="display: block; margin-bottom: 5px; font-weight: 500; color: #374151;">${fieldLabel}${field.required ? ' *' : ''}</label>
                                    <input type="${fieldType}" name="${fieldName}" style="
                                        width: 100%;
                                        padding: 8px 12px;
                                        border: 1px solid #d1d5db;
                                        border-radius: 4px;
                                        font-family: 'Inter', sans-serif;
                                    " ${field.required ? 'required' : ''}>
                                </div>
                            `;
                    }
                };

                return `
                    <div class="widget-form" data-widget-id="${san(instance.id)}" style="
                        background-color: ${s(props.backgroundColor)};
                        padding: ${s(props.padding)};
                        border-radius: ${s(props.borderRadius)};
                        border: ${s(props.border)};
                        margin: ${s(props.margin)};
                    ">
                        <h3 style="margin: 0 0 20px 0; color: #111827; font-size: 18px; font-weight: 600;">${san(props.title)}</h3>
                        <form onsubmit="event.preventDefault(); window.Widgets.execute('${san(instance.id)}', 'submit', {formData: new FormData(this)})">
                            ${props.fields.map(renderField).join('')}
                            <button type="submit" style="
                                background-color: #3b82f6;
                                color: white;
                                padding: 10px 20px;
                                border: none;
                                border-radius: 4px;
                                font-weight: 500;
                                cursor: pointer;
                                font-family: 'Inter', sans-serif;
                            ">${san(props.submitText)}</button>
                        </form>
                    </div>
                `;
            }
        });

        // SoundCloud Widget
        this.register({
            id: 'soundcloud',
            name: 'SoundCloud Player',
            version: '1.0.0',
            category: 'media',
            essential: false,
            icon: 'music_note',
            description: 'SoundCloud audio player widget',
            permissions: ['read', 'write'],
            defaultProps: {
                trackUrl: '',
                autoplay: false,
                hideRelated: false,
                showComments: true,
                showUser: true,
                showReposts: false,
                visual: true,
                width: '100%',
                height: '166px',
                margin: '0px'
            },
            onOpen: async function(instance, options) {
                window.Renderer.renderWidget(instance);
            },
            onClose: async function(instance) {
                // Cleanup if needed
            },
            actions: {
                updateTrack: async function(instance, data) {
                    instance.state.trackUrl = data.trackUrl;
                    window.Renderer.updateWidget(instance);
                    return { success: true };
                },
                updateSettings: async function(instance, data) {
                    instance.state = { ...instance.state, ...data };
                    window.Renderer.updateWidget(instance);
                    return { success: true };
                }
            },
            render: function(instance) {
                const props = { ...this.defaultProps, ...instance.options, ...instance.state };
                const s = window.Widgets._sanitizeCss;
                const san = window.Widgets._sanitize;
                
                // Extract track ID from URL
                let trackId = '';
                if (props.trackUrl) {
                    const match = props.trackUrl.match(/soundcloud\.com\/.*\/([^\/\?]+)/);
                    if (match) {
                        trackId = match[1];
                    }
                }
                
                if (!trackId) {
                    // Default placeholder
                    return `
                        <div class="widget-soundcloud" data-widget-id="${san(instance.id)}" style="
                            background-color: #f50;
                            color: white;
                            padding: 40px;
                            text-align: center;
                            border-radius: 8px;
                            margin: ${s(props.margin)};
                        ">
                            <div style="font-size: 48px; margin-bottom: 10px;">🎵</div>
                            <div style="font-size: 16px; font-weight: bold;">SoundCloud Player</div>
                            <div style="font-size: 14px; opacity: 0.8;">Add a SoundCloud URL to display track</div>
                        </div>
                    `;
                }
                
                const iframeUrl = `https://w.soundcloud.com/player/?url=${encodeURIComponent(props.trackUrl)}&auto_play=${props.autoplay}&hide_related=${props.hideRelated}&show_comments=${props.showComments}&show_user=${props.showUser}&show_reposts=${props.showReposts}&visual=${props.visual}`;
                
                return `
                    <div class="widget-soundcloud" data-widget-id="${san(instance.id)}" style="
                        width: ${s(props.width)};
                        height: ${s(props.height)};
                        margin: ${s(props.margin)};
                        border-radius: 8px;
                        overflow: hidden;
                    ">
                        <iframe 
                            width="100%" 
                            height="100%" 
                            scrolling="no" 
                            frameborder="no" 
                            allow="autoplay"
                            src="${san(iframeUrl)}">
                        </iframe>
                    </div>
                `;
            }
        });

        // Spotify Widget
        this.register({
            id: 'spotify',
            name: 'Spotify Player',
            version: '1.0.0',
            category: 'media',
            essential: false,
            icon: 'headphones',
            description: 'Spotify music player widget',
            permissions: ['read', 'write'],
            defaultProps: {
                type: 'track', // track, album, playlist, artist
                spotifyUri: '',
                width: '100%',
                height: '152px',
                theme: 'black', // black, white
                view: 'list', // list, coverart
                margin: '0px'
            },
            onOpen: async function(instance, options) {
                window.Renderer.renderWidget(instance);
            },
            onClose: async function(instance) {
                // Cleanup if needed
            },
            actions: {
                updateContent: async function(instance, data) {
                    instance.state.spotifyUri = data.spotifyUri;
                    instance.state.type = data.type || instance.state.type;
                    window.Renderer.updateWidget(instance);
                    return { success: true };
                },
                updateSettings: async function(instance, data) {
                    instance.state = { ...instance.state, ...data };
                    window.Renderer.updateWidget(instance);
                    return { success: true };
                }
            },
            render: function(instance) {
                const props = { ...this.defaultProps, ...instance.options, ...instance.state };
                const s = window.Widgets._sanitizeCss;
                const san = window.Widgets._sanitize;
                
                if (!props.spotifyUri) {
                    // Default placeholder
                    return `
                        <div class="widget-spotify" data-widget-id="${san(instance.id)}" style="
                            background-color: #1db954;
                            color: white;
                            padding: 40px;
                            text-align: center;
                            border-radius: 8px;
                            margin: ${s(props.margin)};
                        ">
                            <div style="font-size: 48px; margin-bottom: 10px;">🎧</div>
                            <div style="font-size: 16px; font-weight: bold;">Spotify Player</div>
                            <div style="font-size: 14px; opacity: 0.8;">Add a Spotify URI to display content</div>
                        </div>
                    `;
                }
                
                // Generate Spotify embed URL
                let embedUrl = '';
                const uri = props.spotifyUri;
                
                if (props.type === 'track' && uri.includes('track:')) {
                    const trackId = uri.split(':')[2];
                    embedUrl = `https://open.spotify.com/embed/track/${trackId}?utm_source=generator&theme=${props.theme}`;
                } else if (props.type === 'album' && uri.includes('album:')) {
                    const albumId = uri.split(':')[2];
                    embedUrl = `https://open.spotify.com/embed/album/${albumId}?utm_source=generator&theme=${props.theme}`;
                } else if (props.type === 'playlist' && uri.includes('playlist:')) {
                    const playlistId = uri.split(':')[2];
                    embedUrl = `https://open.spotify.com/embed/playlist/${playlistId}?utm_source=generator&theme=${props.theme}`;
                } else if (props.type === 'artist' && uri.includes('artist:')) {
                    const artistId = uri.split(':')[2];
                    embedUrl = `https://open.spotify.com/embed/artist/${artistId}?utm_source=generator&theme=${props.theme}`;
                } else {
                    // Fallback for direct URLs
                    embedUrl = `https://open.spotify.com/embed${uri.replace('https://open.spotify.com', '')}?utm_source=generator&theme=${props.theme}`;
                }
                
                return `
                    <div class="widget-spotify" data-widget-id="${san(instance.id)}" style="
                        width: ${s(props.width)};
                        height: ${s(props.height)};
                        margin: ${s(props.margin)};
                        border-radius: 8px;
                        overflow: hidden;
                        background: ${props.theme === 'black' ? '#000' : '#fff'};
                    ">
                        <iframe 
                            src="${san(embedUrl)}" 
                            width="100%" 
                            height="100%" 
                            frameborder="0" 
                            allowtransparency="true" 
                            allow="encrypted-media"
                            style="border-radius: 8px;">
                        </iframe>
                    </div>
                `;
            }
        });

        // Email Capture Widget
        this.register({
            id: 'email-capture',
            name: 'Email Capture',
            version: '1.0.0',
            category: 'marketing',
            essential: false,
            icon: 'email',
            description: 'Email list signup form with marketing integration',
            permissions: ['read', 'write'],
            defaultProps: {
                title: 'Join Our Newsletter',
                description: 'Get the latest updates and exclusive offers delivered to your inbox.',
                buttonText: 'Subscribe',
                listId: '',
                showNameField: false,
                showPhoneField: false,
                backgroundColor: '#ffffff',
                textColor: '#1f2937',
                buttonColor: '#3b82f6',
                padding: '30px',
                borderRadius: '12px',
                border: '1px solid #e5e7eb',
                margin: '0px',
                successMessage: 'Thanks for subscribing! Check your email for confirmation.',
                errorMessage: 'Something went wrong. Please try again.'
            },
            onOpen: async function(instance, options) {
                window.Renderer.renderWidget(instance);
            },
            onClose: async function(instance) {
                // Cleanup if needed
            },
            actions: {
                updateContent: async function(instance, data) {
                    instance.state = { ...instance.state, ...data };
                    window.Renderer.updateWidget(instance);
                    return { success: true };
                },
                updateSettings: async function(instance, data) {
                    instance.state = { ...instance.state, ...data };
                    window.Renderer.updateWidget(instance);
                    return { success: true };
                }
            },
            render: function(instance) {
                const props = { ...this.defaultProps, ...instance.options, ...instance.state };
                const s = window.Widgets._sanitizeCss;
                const san = window.Widgets._sanitize;
                
                return `
                    <div class="widget-email-capture" data-widget-id="${san(instance.id)}" style="
                        background-color: ${s(props.backgroundColor)};
                        color: ${s(props.textColor)};
                        padding: ${s(props.padding)};
                        border-radius: ${s(props.borderRadius)};
                        border: ${s(props.border)};
                        margin: ${s(props.margin)};
                        text-align: center;
                    ">
                        <div class="email-capture-content">
                            <h3 style="margin: 0 0 10px 0; font-size: 24px; font-weight: bold;">${san(props.title)}</h3>
                            <p style="margin: 0 0 20px 0; font-size: 16px; line-height: 1.5;">${san(props.description)}</p>
                            
                            <form class="email-capture-form" onsubmit="event.preventDefault(); window.Widgets.execute('${san(instance.id)}', 'handleSignup', {formData: new FormData(this)})">
                                ${props.showNameField ? `
                                    <div style="margin-bottom: 15px;">
                                        <input type="text" name="firstName" placeholder="First Name" required
                                               style="
                                                   width: 100%;
                                                   padding: 12px 16px;
                                                   border: 1px solid #d1d5db;
                                                   border-radius: 8px;
                                                   font-size: 16px;
                                                   font-family: 'Inter', sans-serif;
                                                   box-sizing: border-box;
                                               ">
                                    </div>
                                ` : ''}
                                
                                <div style="margin-bottom: 15px;">
                                    <input type="email" name="email" placeholder="Enter your email" required
                                           style="
                                               width: 100%;
                                               padding: 12px 16px;
                                               border: 1px solid #d1d5db;
                                               border-radius: 8px;
                                               font-size: 16px;
                                               font-family: 'Inter', sans-serif;
                                               box-sizing: border-box;
                                           ">
                                </div>
                                
                                ${props.showPhoneField ? `
                                    <div style="margin-bottom: 15px;">
                                        <input type="tel" name="phone" placeholder="Phone (optional)"
                                               style="
                                                   width: 100%;
                                                   padding: 12px 16px;
                                                   border: 1px solid #d1d5db;
                                                   border-radius: 8px;
                                                   font-size: 16px;
                                                   font-family: 'Inter', sans-serif;
                                                   box-sizing: border-box;
                                               ">
                                    </div>
                                ` : ''}
                                
                                <button type="submit" style="
                                    background-color: ${s(props.buttonColor)};
                                    color: white;
                                    padding: 12px 24px;
                                    border: none;
                                    border-radius: 8px;
                                    font-size: 16px;
                                    font-weight: 600;
                                    cursor: pointer;
                                    width: 100%;
                                    font-family: 'Inter', sans-serif;
                                    transition: all 0.2s ease;
                                " onmouseover="this.style.transform='translateY(-1px)'" onmouseout="this.style.transform='translateY(0)'">
                                    ${san(props.buttonText)}
                                </button>
                            </form>
                            
                            <div class="email-capture-message" style="margin-top: 15px; font-size: 14px; min-height: 20px;"></div>
                        </div>
                    </div>
                `;
            },
            actions: {
                handleSignup: async function(instance, data) {
                    const formData = data.formData;
                    const email = formData.get('email');
                    const firstName = formData.get('firstName') || '';
                    const phone = formData.get('phone') || '';
                    
                    try {
                        // Add to email marketing system
                        if (window.EmailMarketing) {
                            const result = await window.EmailMarketing.addSubscriber(
                                instance.state.listId || 'default', 
                                {
                                    email: email,
                                    firstName: firstName,
                                    phone: phone,
                                    source: 'widget',
                                    customFields: {
                                        widgetId: instance.id,
                                        pageUrl: window.location.href
                                    }
                                }
                            );
                            
                            if (result.success) {
                                // Show success message
                                const messageEl = document.querySelector(`[data-widget-id="${instance.id}"] .email-capture-message`);
                                if (messageEl) {
                                    messageEl.innerHTML = `<span style="color: #10b981;">✓ ${instance.state.successMessage}</span>`;
                                }
                                
                                // Clear form
                                const form = document.querySelector(`[data-widget-id="${instance.id}"] .email-capture-form`);
                                if (form) {
                                    form.reset();
                                }
                                
                                // Track analytics
                                if (window.Analytics) {
                                    window.Analytics.trackEvent('email_signup', {
                                        widgetId: instance.id,
                                        listId: instance.state.listId
                                    });
                                }
                                
                                return { success: true, message: 'Email captured successfully' };
                            } else {
                                throw new Error(result.message || 'Failed to subscribe');
                            }
                        } else {
                            // Fallback - just store in localStorage
                            const subscribers = JSON.parse(localStorage.getItem('email_subscribers') || '[]');
                            subscribers.push({
                                email: email,
                                firstName: firstName,
                                phone: phone,
                                created: Date.now(),
                                source: 'widget'
                            });
                            localStorage.setItem('email_subscribers', JSON.stringify(subscribers));
                            
                            // Show success message
                            const messageEl = document.querySelector(`[data-widget-id="${instance.id}"] .email-capture-message`);
                            if (messageEl) {
                                messageEl.innerHTML = `<span style="color: #10b981;">✓ ${instance.state.successMessage}</span>`;
                            }
                            
                            return { success: true, message: 'Email captured (local storage)' };
                        }
                    } catch (error) {
                        // Show error message
                        const messageEl = document.querySelector(`[data-widget-id="${instance.id}"] .email-capture-message`);
                        if (messageEl) {
                            messageEl.innerHTML = `<span style="color: #ef4444;">✗ ${instance.state.errorMessage}</span>`;
                        }
                        
                        if (window.Debugger) {
                            window.Debugger.logError('Email signup failed', error);
                        }
                        
                        return { success: false, error: error.message };
                    }
                }
            }
        });

        // Discord Widget
        this.register({
            id: 'discord',
            name: 'Discord Server',
            version: '1.0.0',
            category: 'social',
            essential: false,
            icon: 'forum',
            description: 'Discord server widget with invite and member count',
            permissions: ['read', 'write'],
            defaultProps: {
                serverId: '',
                inviteCode: '',
                widgetType: 'invite', // invite, widget, status
                showOnlineCount: true,
                showMemberCount: true,
                theme: 'dark', // dark, light
                width: '100%',
                height: '400px',
                backgroundColor: '#5865F2',
                textColor: '#ffffff',
                borderRadius: '8px',
                margin: '0px'
            },
            onOpen: async function(instance, options) {
                window.Renderer.renderWidget(instance);
            },
            onClose: async function(instance) {
                // Cleanup if needed
            },
            actions: {
                updateServer: async function(instance, data) {
                    instance.state.serverId = data.serverId;
                    instance.state.inviteCode = data.inviteCode;
                    window.Renderer.updateWidget(instance);
                    return { success: true };
                },
                updateSettings: async function(instance, data) {
                    instance.state = { ...instance.state, ...data };
                    window.Renderer.updateWidget(instance);
                    return { success: true };
                }
            },
            render: function(instance) {
                const props = { ...this.defaultProps, ...instance.options, ...instance.state };
                const s = window.Widgets._sanitizeCss;
                const san = window.Widgets._sanitize;
                
                if (!props.serverId && !props.inviteCode) {
                    // Default placeholder
                    return `
                        <div class="widget-discord" data-widget-id="${san(instance.id)}" style="
                            background-color: ${s(props.backgroundColor)};
                            color: ${s(props.textColor)};
                            padding: 40px;
                            text-align: center;
                            border-radius: ${s(props.borderRadius)};
                            margin: ${s(props.margin)};
                        ">
                            <div style="font-size: 48px; margin-bottom: 10px;">🎮</div>
                            <div style="font-size: 16px; font-weight: bold;">Discord Server</div>
                            <div style="font-size: 14px; opacity: 0.8;">Add server ID or invite code to display</div>
                        </div>
                    `;
                }
                
                if (props.widgetType === 'invite') {
                    // Discord invite button
                    const inviteUrl = props.inviteCode ? 
                        `https://discord.gg/${san(props.inviteCode)}` : 
                        `https://discord.com/channels/${san(props.serverId)}`;
                    
                    return `
                        <div class="widget-discord" data-widget-id="${san(instance.id)}" style="
                            background-color: ${s(props.backgroundColor)};
                            color: ${s(props.textColor)};
                            padding: 30px;
                            text-align: center;
                            border-radius: ${s(props.borderRadius)};
                            margin: ${s(props.margin)};
                        ">
                            <div style="font-size: 32px; margin-bottom: 15px;">🎮</div>
                            <h3 style="margin: 0 0 10px 0; font-size: 20px; font-weight: bold;">Join Our Discord</h3>
                            <p style="margin: 0 0 20px 0; opacity: 0.9;">Connect with our community</p>
                            <a href="${inviteUrl}" target="_blank" style="
                                display: inline-block;
                                padding: 12px 24px;
                                background: rgba(255,255,255,0.2);
                                color: white;
                                text-decoration: none;
                                border-radius: 6px;
                                font-weight: 600;
                                transition: all 0.2s ease;
                            " onmouseover="this.style.background='rgba(255,255,255,0.3)'" onmouseout="this.style.background='rgba(255,255,255,0.2)'">
                                Join Server
                            </a>
                        </div>
                    `;
                } else if (props.widgetType === 'widget' && props.serverId) {
                    // Discord server widget iframe
                    return `
                        <div class="widget-discord" data-widget-id="${san(instance.id)}" style="
                            width: ${s(props.width)};
                            height: ${s(props.height)};
                            margin: ${s(props.margin)};
                            border-radius: ${s(props.borderRadius)};
                            overflow: hidden;
                        ">
                            <iframe 
                                src="https://discord.com/widget?id=${san(props.serverId)}&theme=${san(props.theme)}" 
                                width="100%" 
                                height="100%" 
                                allowtransparency="true" 
                                frameborder="0"
                                sandbox="allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts">
                            </iframe>
                        </div>
                    `;
                } else {
                    // Server status display
                    return `
                        <div class="widget-discord" data-widget-id="${san(instance.id)}" style="
                            background-color: ${s(props.backgroundColor)};
                            color: ${s(props.textColor)};
                            padding: 20px;
                            border-radius: ${s(props.borderRadius)};
                            margin: ${s(props.margin)};
                        ">
                            <div style="display: flex; align-items: center; gap: 12px;">
                                <div style="
                                    width: 12px;
                                    height: 12px;
                                    background: #3BA55C;
                                    border-radius: 50%;
                                    animation: pulse 2s infinite;
                                "></div>
                                <div>
                                    <div style="font-weight: 600;">Server Online</div>
                                    <div style="font-size: 12px; opacity: 0.8;">Join our Discord community</div>
                                </div>
                            </div>
                            <style>
                                @keyframes pulse {
                                    0%, 100% { opacity: 1; }
                                    50% { opacity: 0.5; }
                                }
                            </style>
                        </div>
                    `;
                }
            }
        });

        // NightShade Background Widget (Optional - User Choice)
        this.register({
            id: 'nightshade',
            name: 'NightShade Background',
            version: '2.4.0',
            category: 'backgrounds',
            essential: false,
            icon: 'nightlight',
            description: 'Dual-layer ambience system with background effects and sleep mode',
            permissions: ['read', 'write'],
            defaultProps: {
                enabled: true,
                autoInit: true,
                preset: 'focus', // focus, relax, warm, dark
                dimmer: 0,
                warmth: 0,
                showControls: true,
                showClock: true,
                enableSleepMode: true,
                enableMusic: false,
                musicVolume: 50,
                backgroundColor: '#0f172a',
                blobColor1: '#1e3a8a',
                blobColor2: '#581c87',
                zIndex: -1
            },
            onOpen: async function(instance, options) {
                if (instance.state.autoInit) {
                    this._initNightShade(instance);
                }
                window.Renderer.renderWidget(instance);
            },
            onClose: async function(instance) {
                this._cleanupNightShade(instance);
            },
            actions: {
                updateSettings: async function(instance, data) {
                    instance.state = { ...instance.state, ...data };
                    this._updateNightShade(instance);
                    return { success: true };
                },
                toggleSleep: async function(instance, data) {
                    if (window.NightShade) {
                        if (data.sleep) {
                            window.NightShade.sleep();
                        } else {
                            window.NightShade.wake();
                        }
                    }
                    return { success: true };
                },
                setPreset: async function(instance, data) {
                    const preset = data.preset;
                    let dimmer = 0, warmth = 0;
                    
                    switch(preset) {
                        case 'dark':
                            dimmer = 90; warmth = 0; break;
                        case 'focus':
                            dimmer = 40; warmth = 0; break;
                        case 'relax':
                            dimmer = 30; warmth = 50; break;
                        case 'warm':
                            dimmer = 10; warmth = 80; break;
                    }
                    
                    instance.state.preset = preset;
                    instance.state.dimmer = dimmer;
                    instance.state.warmth = warmth;
                    
                    this._updateNightShade(instance);
                    return { success: true };
                }
            },
            render: function(instance) {
                const props = { ...this.defaultProps, ...instance.options, ...instance.state };
                
                // NightShade is a background system, so it doesn't render visible content
                // It manages the background layers through JavaScript
                return `
                    <div class="widget-nightshade" data-widget-id="${instance.id}" style="display: none;">
                        <!-- NightShade background system initialized -->
                    </div>
                `;
            },
            _initNightShade: function(instance) {
                if (window.NightShade) {
                    // NightShade already initialized globally
                    return;
                }
                
                // Inject NightShade code
                const nightshadeCode = this._getNightShadeCode();
                const script = document.createElement('script');
                script.textContent = nightshadeCode;
                document.head.appendChild(script);
                
                // Store instance reference
                instance._nightshadeInitialized = true;
            },
            _updateNightShade: function(instance) {
                // Update NightShade settings if it's initialized
                if (window.NightShade && instance._nightshadeInitialized) {
                    // Apply preset changes
                    if (instance.state.preset) {
                        const presetBtn = document.querySelector(`[data-p="${instance.state.preset}"]`);
                        if (presetBtn) {
                            presetBtn.click();
                        }
                    }
                }
            },
            _cleanupNightShade: function(instance) {
                // Cleanup if needed
                instance._nightshadeInitialized = false;
            },
            _getNightShadeCode: function() {
                return `
                    /**
                     * NightShade v2.4 - Dual-Layer Ambience System
                     * Layer 1: Background (Behind Icons)
                     * Layer 2: UI/Sleep (On Top of Everything)
                     */

                    (function() {
                        const NS_BG_ID = 'ns-background';
                        const NS_UI_ID = 'ns-ui';
                        const ASSET_MUSIC = 'assets/standby.mp3';
                        
                        // --- CSS ---
                        const STYLES = \`
                            /* 1. BACKGROUND CONTAINER (Behind Icons) */
                            #\${NS_BG_ID} {
                                position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
                                z-index: -1 !important; /* STRICTLY BEHIND DESKTOP */
                                overflow: hidden; pointer-events: none;
                                transition: background 1s ease;
                            }

                            /* 2. UI CONTAINER (Controls, Dimmer, Sleep Overlay) */
                            #\${NS_UI_ID} {
                                position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
                                z-index: 50; /* Above Desktop, Below Alerts */
                                pointer-events: none; /* Let clicks pass through */
                                overflow: hidden;
                            }

                            /* SLEEP STATE (Max Z-Index, Opaque) */
                            #\${NS_UI_ID}.sleeping {
                                z-index: 2147483647 !important; /* On top of EVERYTHING */
                                background-color: #000 !important;
                                pointer-events: auto !important; /* Capture clicks to wake */
                                cursor: none;
                            }

                            /* INTERACTIVE STATE (Panel Open) */
                            #\${NS_UI_ID}.interactive {
                                z-index: 9999 !important;
                                pointer-events: auto !important;
                            }

                            /* LAYERS */
                            .ns-layer { position: absolute; inset: 0; pointer-events: none; transition: opacity 1s ease; }
                            
                            #ns-dimmer { background: #000; opacity: 0; z-index: 10; transition: opacity 0.5s; }
                            #ns-warmth { background: #ea580c; mix-blend-mode: multiply; opacity: 0; z-index: 5; }
                            
                            #ns-ambient { opacity: 0; transition: opacity 2s ease; }
                            .ns-blob {
                                position: absolute; border-radius: 50%; filter: blur(80px); opacity: 0.4;
                                animation: ns-float 20s infinite ease-in-out;
                            }
                            @keyframes ns-float {
                                0%, 100% { transform: translate(0, 0) scale(1); }
                                33% { transform: translate(30px, -50px) scale(1.1); }
                                66% { transform: translate(-20px, 20px) scale(0.9); }
                            }

                            /* CLOCK */
                            #ns-clock {
                                z-index: 30; display: flex; flex-direction: column; 
                                align-items: center; justify-content: center;
                                opacity: 0; transition: opacity 0.5s;
                            }
                            .ns-time { font-size: 15vw; font-weight: 700; color: rgba(255,255,255,0.08); line-height: 1; font-family: system-ui; }
                            .ns-date { font-size: 1.5rem; color: rgba(255,255,255,0.2); letter-spacing: 0.2em; text-transform: uppercase; margin-top: 1rem; }

                            /* WAKE ZONE */
                            #ns-wake-zone {
                                position: absolute; inset: 0; z-index: 100;
                                display: none; /* Only active when sleeping */
                            }

                            /* CONTROLS UI */
                            #ns-trigger {
                                position: absolute; bottom: 20px; right: 20px; z-index: 50;
                                width: 48px; height: 48px;
                                background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2);
                                border-radius: 50%; display: flex; align-items: center; justify-content: center;
                                cursor: pointer; pointer-events: auto; backdrop-filter: blur(4px);
                                transition: all 0.2s; opacity: 0.6;
                            }
                            #ns-trigger:hover { opacity: 1; transform: scale(1.1); }

                            #ns-panel {
                                position: absolute; top: 50%; left: 50%;
                                transform: translate(-50%, -50%) scale(0.95);
                                width: 360px;
                                background: rgba(20, 20, 25, 0.95);
                                border: 1px solid rgba(255,255,255,0.15);
                                border-radius: 16px; padding: 24px;
                                z-index: 60; opacity: 0; pointer-events: none;
                                transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
                                box-shadow: 0 50px 100px -20px rgba(0,0,0,0.8);
                                backdrop-filter: blur(20px);
                            }
                            #ns-panel.open { opacity: 1; transform: translate(-50%, -50%) scale(1); pointer-events: auto; }

                            /* PRESETS GRID */
                            .ns-presets { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 20px; }
                            .ns-preset { 
                                height: 48px; border-radius: 8px; cursor: pointer; 
                                border: 2px solid rgba(255,255,255,0.1); transition: transform 0.1s, border-color 0.2s;
                            }
                            .ns-preset:hover { border-color: #fff; }
                            .ns-preset:active { transform: scale(0.95); }

                            /* General UI Elements */
                            .ns-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
                            .ns-label { font-size: 0.85rem; color: #9ca3af; font-weight: 500; font-family: system-ui; }
                            input[type=range] { width: 100%; margin: 8px 0 20px; accent-color: #6366f1; cursor: pointer; pointer-events: auto; }
                            
                            .ns-btn-icon {
                                cursor: pointer; padding: 6px; border-radius: 50%; background: rgba(255,255,255,0.1);
                                display: flex; align-items: center; justify-content: center; pointer-events: auto;
                            }
                            .ns-btn-icon.active { background: #6366f1; color: white; }

                            #ns-btnSleep {
                                width: 100%; padding: 14px; background: #6366f1; color: white;
                                border: none; border-radius: 8px; font-weight: 700; cursor: pointer;
                                display: flex; align-items: center; justify-content: center; gap: 8px;
                                margin-top: 20px; pointer-events: auto;
                            }
                            #ns-btnSleep:hover { background: #4f46e5; }
                        \`;

                        // --- HTML: BACKGROUND LAYER (Behind Icons) ---
                        const HTML_BG = \`
                            <div id="ns-ambient" class="ns-layer">
                                <div class="ns-blob" style="top:20%; left:20%; width:400px; height:400px; background:#1e3a8a;"></div>
                                <div class="ns-blob" style="bottom:20%; right:20%; width:400px; height:400px; background:#581c87; animation-delay:-5s;"></div>
                            </div>
                            <div id="ns-warmth" class="ns-layer"></div>
                        \`;

                        // --- HTML: UI LAYER (Controls + Dimmer + Sleep Overlay) ---
                        const HTML_UI = \`
                            <div id="ns-wake-zone"></div>
                            <div id="ns-dimmer" class="ns-layer"></div>
                            <div id="ns-clock" class="ns-layer">
                                <div class="ns-time">00:00</div>
                                <div class="ns-date">System Standby</div>
                                <div style="margin-top:20px; font-size:12px; opacity:0.5; color:#fff;">Click to Wake</div>
                            </div>
                            <div id="ns-trigger" title="Ambience">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
                            </div>
                            <div id="ns-panel">
                                <div class="ns-row">
                                    <span style="font-weight:600; font-size:1.1rem; color:#fff;">Ambience</span>
                                    <div id="ns-close" style="cursor:pointer; padding:4px; color:#aaa; pointer-events:auto;"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></div>
                                </div>
                                <div class="ns-label">Presets</div>
                                <div class="ns-presets">
                                    <div class="ns-preset" data-p="focus" style="background:#0f172a" title="Focus"></div>
                                    <div class="ns-preset" data-p="relax" style="background: linear-gradient(135deg, #1e1b4b, #312e81)" title="Relax"></div>
                                    <div class="ns-preset" data-p="warm" style="background: linear-gradient(135deg, #431407, #7c2d12)" title="Warm"></div>
                                    <div class="ns-preset" data-p="dark" style="background:#000000" title="Dark"></div>
                                </div>
                                <div class="ns-label">Dimmer <span id="val-dim" style="float:right; opacity:0.5">0%</span></div>
                                <input type="range" id="inp-dim" min="0" max="95" value="0">
                                <div class="ns-label">Warmth <span id="val-warm" style="float:right; opacity:0.5">0%</span></div>
                                <input type="range" id="inp-warm" min="0" max="90" value="0">
                                <div class="ns-row">
                                    <span class="ns-label">Soundscape</span>
                                    <div id="btn-music" class="ns-btn-icon" title="Play/Pause">
                                        <svg id="icon-play" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M5 3l14 9-14 9V3z"></path></svg>
                                        <svg id="icon-pause" style="display:none" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M6 4h4v16H6zm8 0h4v16h-4z"></path></svg>
                                    </div>
                                </div>
                                <div class="ns-label" style="margin-top:-10px; font-size:10px; opacity:0.6;">Loop: standby.mp3</div>
                                <input type="range" id="inp-vol" min="0" max="100" value="50" style="margin-top:10px;">
                                <button id="ns-btnSleep">ENTER SLEEP MODE</button>
                            </div>
                        \`;

                        // --- LOGIC ---
                        let state = { dimmer: 0, warmth: 0, sleeping: false, panel: false, musicPlaying: false, musicVolume: 50, autoMusic: false };
                        const els = {};
                        let bgMusic = null;

                        function init() {
                            if (document.getElementById(NS_UI_ID)) return;

                            const bgRoot = document.createElement('div'); bgRoot.id = NS_BG_ID; bgRoot.innerHTML = HTML_BG;
                            document.body.insertBefore(bgRoot, document.body.firstChild);

                            const uiRoot = document.createElement('div'); uiRoot.id = NS_UI_ID; uiRoot.innerHTML = HTML_UI;
                            document.body.appendChild(uiRoot);

                            const style = document.createElement('style'); style.textContent = STYLES;
                            document.head.appendChild(style);

                            bgMusic = new Audio(ASSET_MUSIC); bgMusic.loop = true; bgMusic.volume = 0.5;

                            const qBg = (s) => bgRoot.querySelector(s);
                            const qUi = (s) => uiRoot.querySelector(s);
                            els.bgRoot = bgRoot; els.uiRoot = uiRoot; els.ambient = qBg('#ns-ambient'); els.warmth = qBg('#ns-warmth');
                            els.dimmer = qUi('#ns-dimmer'); els.clock = qUi('#ns-clock'); els.panel = qUi('#ns-panel'); els.wakeZone = qUi('#ns-wake-zone');
                            els.time = qUi('.ns-time'); els.date = qUi('.ns-date');

                            qUi('#ns-trigger').onclick = (e) => { e.stopPropagation(); togglePanel(true); };
                            qUi('#ns-close').onclick = () => togglePanel(false);
                            qUi('#ns-btnSleep').onclick = enterSleepMode;
                            els.wakeZone.onclick = exitSleepMode;
                            
                            qUi('#inp-dim').oninput = (e) => { state.dimmer = e.target.value; render(); };
                            qUi('#inp-warm').oninput = (e) => { state.warmth = e.target.value; render(); };
                            qUi('#inp-vol').oninput = (e) => { state.musicVolume = e.target.value; bgMusic.volume = state.musicVolume / 100; };

                            const btnMusic = qUi('#btn-music');
                            btnMusic.onclick = () => {
                                if (state.musicPlaying) { bgMusic.pause(); state.musicPlaying = false; state.autoMusic = false; }
                                else { bgMusic.play().catch(console.warn); state.musicPlaying = true; state.autoMusic = false; }
                                render();
                            };

                            uiRoot.querySelectorAll('.ns-preset').forEach(btn => {
                                btn.onclick = () => {
                                    const p = btn.dataset.p;
                                    if(p === 'dark') { state.dimmer=90; state.warmth=0; }
                                    if(p === 'focus') { state.dimmer=40; state.warmth=0; }
                                    if(p === 'relax') { state.dimmer=30; state.warmth=50; }
                                    if(p === 'warm') { state.dimmer=10; state.warmth=80; }
                                    qUi('#inp-dim').value = state.dimmer; qUi('#inp-warm').value = state.warmth;
                                    render();
                                };
                            });

                            setInterval(() => {
                                const now = new Date();
                                els.time.innerText = \`\${String(now.getHours()).padStart(2,'0')}:\${String(now.getMinutes()).padStart(2,'0')}\`;
                                els.date.innerText = now.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
                            }, 1000);

                            window.NightShade = { sleep: enterSleepMode, wake: exitSleepMode };
                            window.addEventListener('nightshade:sleep', enterSleepMode);
                            render();
                        }

                        function togglePanel(show) { state.panel = show; render(); }

                        function enterSleepMode() {
                            if(state.sleeping) return;
                            state.sleeping = true; state.panel = false;
                            if (!state.musicPlaying) { bgMusic.play().then(() => { state.musicPlaying = true; state.autoMusic = true; render(); }).catch(console.warn); }
                            render();
                            if(document.documentElement.requestFullscreen) { document.documentElement.requestFullscreen().catch(()=>{}); }
                        }

                        function exitSleepMode() {
                            if(!state.sleeping) return;
                            state.sleeping = false;
                            if (state.musicPlaying && state.autoMusic) { bgMusic.pause(); state.musicPlaying = false; state.autoMusic = false; }
                            render();
                            if(document.exitFullscreen) { document.exitFullscreen().catch(()=>{}); }
                        }

                        function render() {
                            els.dimmer.style.opacity = state.dimmer / 100;
                            els.warmth.style.opacity = state.warmth / 100;
                            if (state.panel) { els.panel.classList.add('open'); els.uiRoot.classList.add('interactive'); }
                            else { els.panel.classList.remove('open'); els.uiRoot.classList.remove('interactive'); }

                            if (state.sleeping) {
                                els.uiRoot.classList.add('sleeping'); els.wakeZone.style.display = 'block';
                                els.clock.style.opacity = 1; els.dimmer.style.opacity = 0.95; els.ambient.style.opacity = 0.5;
                            } else {
                                els.uiRoot.classList.remove('sleeping'); els.wakeZone.style.display = 'none';
                                els.clock.style.opacity = 0; els.ambient.style.opacity = 0;
                            }

                            const root = els.uiRoot;
                            const iconPlay = root.querySelector('#icon-play'); const iconPause = root.querySelector('#icon-pause');
                            const btnMusic = root.querySelector('#btn-music');
                            btnMusic.classList.toggle('active', state.musicPlaying);
                            iconPlay.style.display = state.musicPlaying ? 'none' : 'block';
                            iconPause.style.display = state.musicPlaying ? 'block' : 'none';
                            root.querySelector('#val-dim').innerText = state.dimmer + '%';
                            root.querySelector('#val-warm').innerText = state.warmth + '%';
                        }

                        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
                    })();
                `;
            }
        });

        // Favicon + Links Widget (NEW)
        this.register({
            id: 'favicon-links',
            name: 'Favicon & Links',
            version: '1.0.0',
            category: 'social',
            essential: false,
            icon: 'link',
            description: 'Favicon display with link collection (LinkTree-style)',
            permissions: ['read', 'write'],
            defaultProps: {
                favicon: '',
                title: 'My Links',
                description: 'Connect with me',
                backgroundColor: '#1a1b26',
                textColor: '#ffffff',
                accentColor: '#3b82f6',
                borderRadius: '12px',
                padding: '24px',
                links: [
                    { id: '1', title: 'GitHub', url: 'https://github.com', icon: 'code', color: '#333' },
                    { id: '2', title: 'Twitter', url: 'https://twitter.com', icon: 'alternate_email', color: '#1da1f2' },
                    { id: '3', title: 'Website', url: 'https://example.com', icon: 'language', color: '#6366f1' }
                ]
            },
            onOpen: function(instance) {
                // Initialize favicon display
                if (instance.options.favicon) {
                    const faviconEl = document.querySelector(`[data-widget-id="${instance.id}"] .favicon-display`);
                    if (faviconEl) {
                        faviconEl.src = instance.options.favicon;
                    }
                }
            },
            render: function(instance) {
                const props = { ...this.defaultProps, ...instance.options, ...instance.state };
                
                const linksHtml = props.links.map(link => `
                    <a href="${this._sanitizeUrl(link.url)}" 
                       target="_blank" 
                       rel="noopener noreferrer"
                       class="link-item"
                       style="background-color: ${link.color || props.accentColor}; color: white;">
                        <span class="material-symbols-outlined">${link.icon || 'link'}</span>
                        <span>${this._sanitize(link.title)}</span>
                    </a>
                `).join('');
                
                return `
                    <div class="widget-favicon-links" data-widget-id="${instance.id}" style="
                        background-color: ${this._sanitizeCss(props.backgroundColor)};
                        color: ${this._sanitizeCss(props.textColor)};
                        border-radius: ${this._sanitizeCss(props.borderRadius)};
                        padding: ${this._sanitizeCss(props.padding)};
                        text-align: center;
                        max-width: 400px;
                        margin: 0 auto;
                    ">
                        ${props.favicon ? `
                            <div class="favicon-container" style="margin-bottom: 16px;">
                                <img src="${this._sanitizeUrl(props.favicon)}" 
                                     alt="Favicon" 
                                     class="favicon-display"
                                     style="
                                        width: 80px;
                                        height: 80px;
                                        border-radius: 50%;
                                        object-fit: cover;
                                        border: 3px solid ${this._sanitizeCss(props.accentColor)};
                                     ">
                            </div>
                        ` : ''}
                        
                        <h3 style="margin: 0 0 8px 0; font-size: 24px; font-weight: 600;">
                            ${this._sanitize(props.title)}
                        </h3>
                        
                        ${props.description ? `
                            <p style="margin: 0 0 24px 0; opacity: 0.8; font-size: 14px;">
                                ${this._sanitize(props.description)}
                            </p>
                        ` : ''}
                        
                        <div class="links-container" style="display: flex; flex-direction: column; gap: 12px;">
                            ${linksHtml}
                        </div>
                        
                        <style>
                            .link-item {
                                display: flex;
                                align-items: center;
                                gap: 12px;
                                padding: 12px 16px;
                                border-radius: 8px;
                                text-decoration: none;
                                transition: transform 0.2s, opacity 0.2s;
                                font-weight: 500;
                            }
                            .link-item:hover {
                                transform: translateY(-2px);
                                opacity: 0.9;
                            }
                            .link-item .material-symbols-outlined {
                                font-size: 20px;
                            }
                        </style>
                    </div>
                `;
            }
        });

        if (window.Debugger) {
            window.Debugger.log('widgets', 'All widgets registered', { 
                widgets: ['text', 'image', 'button', 'container', 'form', 'soundcloud', 'spotify', 'email-capture', 'discord', 'nightshade', 'favicon-links'] 
            });
        }
    },
    
    /**
     * Register a widget
     * @param {object} widget Widget definition
     * @returns {boolean} Success
     */
    register: function(widget) {
        if (!widget || !widget.id) {
            if (window.Debugger) {
                window.Debugger.logError('Widget registration failed: Invalid widget', null, { widget });
            }
            return false;
        }
        
        // Validate widget structure
        if (!this._validateWidget(widget)) {
            return false;
        }
        
        // Check dependencies
        if (widget.dependencies && !this._checkDependencies(widget.dependencies)) {
            if (window.Debugger) {
                window.Debugger.logError(`Widget registration failed: Missing dependencies`, null, { 
                    widgetId: widget.id, 
                    dependencies: widget.dependencies 
                });
            }
            return false;
        }
        
        // Check if widget already exists
        if (this._registry.has(widget.id)) {
            if (window.Debugger) {
                window.Debugger.logWarning(`Widget already registered: ${widget.id}`);
            }
            return false;
        }
        
        // Store widget definition
        this._registry.set(widget.id, {
            ...widget,
            registered: window.Utils ? window.Utils.now() : Date.now()
        });
        
        if (window.Debugger) {
            window.Debugger.log('widgets', `Widget registered: ${widget.id}`, { widget });
        }
        
        return true;
    },
    
    /**
     * Unregister a widget
     * @param {string} widgetId
     * @returns {boolean} Success
     */
    unregister: function(widgetId) {
        if (!this._registry.has(widgetId)) {
            return false;
        }
        
        // Close all instances
        const instances = Array.from(this._instances.values()).filter(i => i.widgetId === widgetId);
        instances.forEach(instance => this.close(instance.id));
        
        this._registry.delete(widgetId);
        
        if (window.Debugger) {
            window.Debugger.log('widgets', `Widget unregistered: ${widgetId}`);
        }
        
        return true;
    },
    
    /**
     * Get widget definition
     * @param {string} widgetId
     * @returns {object|null} Widget definition
     */
    get: function(widgetId) {
        return this._registry.get(widgetId) || null;
    },
    
    /**
     * Get all registered widgets
     * @param {object} filter Optional filter
     * @returns {Array} Widget definitions
     */
    getAll: function(filter = {}) {
        const widgets = Array.from(this._registry.values());
        
        if (filter.type) {
            return widgets.filter(w => w.type === filter.type);
        }
        
        if (filter.enabled !== undefined) {
            return widgets.filter(w => w.enabled !== false);
        }
        
        return widgets;
    },
    
    /**
     * Check widget dependencies
     * @param {array} dependencies Array of required widget IDs
     * @returns {boolean} All dependencies satisfied
     */
    _checkDependencies: function(dependencies) {
        if (!Array.isArray(dependencies)) return true;
        
        for (const depId of dependencies) {
            if (!this._registry.has(depId)) {
                return false;
            }
        }
        
        return true;
    },
    
    /**
     * Get widget dependencies
     * @param {string} widgetId Widget ID
     * @returns {array} Array of dependency widget IDs
     */
    getDependencies: function(widgetId) {
        const widget = this.get(widgetId);
        return widget ? (widget.dependencies || []) : [];
    },
    
    /**
     * Get widgets that depend on this widget
     * @param {string} widgetId Widget ID
     * @returns {array} Array of dependent widget IDs
     */
    getDependents: function(widgetId) {
        const dependents = [];
        
        for (const [id, widget] of this._registry) {
            if (widget.dependencies && widget.dependencies.includes(widgetId)) {
                dependents.push(id);
            }
        }
        
        return dependents;
    },
    
    /**
     * Check if widget can be safely removed
     * @param {string} widgetId Widget ID
     * @returns {object} Safety check result
     */
    canRemoveWidget: function(widgetId) {
        const widget = this.get(widgetId);
        if (!widget) {
            return { canRemove: false, reason: 'Widget not found' };
        }
        
        // Essential widgets cannot be removed
        if (widget.essential) {
            return { canRemove: false, reason: 'Essential widget cannot be removed' };
        }
        
        // Check for dependents
        const dependents = this.getDependents(widgetId);
        if (dependents.length > 0) {
            return { 
                canRemove: false, 
                reason: 'Widget has dependents',
                dependents: dependents
            };
        }
        
        return { canRemove: true };
    },
    
    /**
     * Get dependency graph for all widgets
     * @returns {object} Dependency graph
     */
    getDependencyGraph: function() {
        const graph = {};
        
        for (const [id, widget] of this._registry) {
            graph[id] = {
                dependencies: widget.dependencies || [],
                dependents: this.getDependents(id),
                essential: widget.essential || false
            };
        }
        
        return graph;
    },
    
    /**
     * Open a widget instance
     * @param {string} widgetId
     * @param {object} options Options for widget instance
     * @returns {Promise<string>} Instance ID
     */
    open: async function(widgetId, options = {}) {
        // Check rules first
        if (window.Rules) {
            const result = window.Rules.evaluate({
                action: 'widget.open',
                target: widgetId,
                context: { options }
            });
            
            if (!result.allowed) {
                throw new Error(`Widget open denied: ${result.reason}`);
            }
        }
        
        const widget = this.get(widgetId);
        if (!widget) {
            throw new Error(`Widget not found: ${widgetId}`);
        }
        
        // Create instance
        const instanceId = window.Utils ? window.Utils.uuid() : this._generateId();
        const instance = {
            id: instanceId,
            widgetId,
            options,
            state: {},
            created: window.Utils ? window.Utils.now() : Date.now()
        };
        
        this._instances.set(instanceId, instance);
        
        // Call widget's open handler if it exists
        if (widget.onOpen && typeof widget.onOpen === 'function') {
            try {
                await widget.onOpen(instance, options);
            } catch (e) {
                if (window.Debugger) {
                    window.Debugger.logError(`Widget open handler failed: ${widgetId}`, e);
                }
                this._instances.delete(instanceId);
                throw e;
            }
        }
        
        if (window.Debugger) {
            window.Debugger.logWidgetEvent(widgetId, 'opened', { instanceId, options });
        }
        
        return instanceId;
    },
    
    /**
     * Close a widget instance
     * @param {string} instanceId
     * @returns {Promise<boolean>} Success
     */
    close: async function(instanceId) {
        const instance = this._instances.get(instanceId);
        if (!instance) {
            return false;
        }
        
        const widget = this.get(instance.widgetId);
        
        // Check rules
        if (window.Rules) {
            const result = window.Rules.evaluate({
                action: 'widget.close',
                target: instance.widgetId,
                context: { instanceId }
            });
            
            if (!result.allowed) {
                throw new Error(`Widget close denied: ${result.reason}`);
            }
        }
        
        // Call widget's close handler if it exists
        if (widget && widget.onClose && typeof widget.onClose === 'function') {
            try {
                await widget.onClose(instance);
            } catch (e) {
                if (window.Debugger) {
                    window.Debugger.logError(`Widget close handler failed: ${instance.widgetId}`, e);
                }
            }
        }
        
        this._instances.delete(instanceId);
        
        if (window.Debugger) {
            window.Debugger.logWidgetEvent(instance.widgetId, 'closed', { instanceId });
        }
        
        return true;
    },
    
    /**
     * Execute widget action
     * @param {string} instanceId
     * @param {string} action
     * @param {*} data
     * @returns {Promise<*>} Result
     */
    execute: async function(instanceId, action, data = {}) {
        const instance = this._instances.get(instanceId);
        if (!instance) {
            throw new Error(`Widget instance not found: ${instanceId}`);
        }
        
        const widget = this.get(instance.widgetId);
        if (!widget) {
            throw new Error(`Widget not found: ${instance.widgetId}`);
        }
        
        // Check rules
        if (window.Rules) {
            const result = window.Rules.evaluate({
                action: 'widget.execute',
                target: instance.widgetId,
                context: { instanceId, action, data }
            });
            
            if (!result.allowed) {
                throw new Error(`Widget execute denied: ${result.reason}`);
            }
        }
        
        // Check if action exists
        if (!widget.actions || !widget.actions[action]) {
            throw new Error(`Widget action not found: ${action}`);
        }
        
        const actionHandler = widget.actions[action];
        if (typeof actionHandler !== 'function') {
            throw new Error(`Widget action is not a function: ${action}`);
        }
        
        // Execute action
        try {
            const result = await actionHandler(instance, data);
            
            if (window.Debugger) {
                window.Debugger.logWidgetEvent(instance.widgetId, 'execute', { instanceId, action, data });
            }
            
            return result;
        } catch (e) {
            if (window.Debugger) {
                window.Debugger.logError(`Widget execute failed: ${instance.widgetId}.${action}`, e);
            }
            throw e;
        }
    },
    
    /**
     * Get widget instance
     * @param {string} instanceId
     * @returns {object|null} Instance
     */
    getInstance: function(instanceId) {
        return this._instances.get(instanceId) || null;
    },
    
    /**
     * Get all instances
     * @param {string} widgetId Optional widget ID filter
     * @returns {Array} Instances
     */
    getInstances: function(widgetId = null) {
        const instances = Array.from(this._instances.values());
        if (widgetId) {
            return instances.filter(i => i.widgetId === widgetId);
        }
        return instances;
    },
    
    /**
     * Update widget instance state
     * @param {string} instanceId
     * @param {object} stateUpdate
     * @returns {boolean} Success
     */
    updateState: function(instanceId, stateUpdate) {
        const instance = this._instances.get(instanceId);
        if (!instance) {
            return false;
        }
        
        instance.state = {
            ...instance.state,
            ...stateUpdate
        };
        
        if (window.Debugger) {
            window.Debugger.logStateChange('widget', instanceId, instance.state, stateUpdate);
        }
        
        return true;
    },
    
    /**
     * Request action through rules engine
     * @param {string} action
     * @param {string} target
     * @param {object} context
     * @returns {Promise<object>} Result
     */
    request: async function(action, target, context = {}) {
        if (!window.Rules) {
            throw new Error('Rules engine not available');
        }
        
        const result = window.Rules.evaluate({
            action,
            target,
            context,
            source: 'widget'
        });
        
        if (!result.allowed) {
            throw new Error(`Action denied: ${result.reason}`);
        }
        
        return result;
    },
    
    /**
     * Install widget to project
     * @param {string} widgetId
     * @param {string} projectId
     * @returns {Promise<boolean>} Success
     */
    install: async function(widgetId, projectId) {
        // Check rules
        if (window.Rules) {
            const result = window.Rules.evaluate({
                action: 'widget.install',
                target: widgetId,
                context: { projectId }
            });
            
            if (!result.allowed) {
                throw new Error(`Widget install denied: ${result.reason}`);
            }
        }
        
        const widget = this.get(widgetId);
        if (!widget) {
            throw new Error(`Widget not found: ${widgetId}`);
        }
        
        // Get project
        if (!window.DB) {
            throw new Error('Database not available');
        }
        
        const project = await window.DB.getProject(projectId);
        if (!project) {
            throw new Error(`Project not found: ${projectId}`);
        }
        
        // Add widget to project's installed list
        if (!project.widgets.installed.includes(widgetId)) {
            project.widgets.installed.push(widgetId);
            await window.DB.saveProject(project);
        }
        
        if (window.Debugger) {
            window.Debugger.logWidgetEvent(widgetId, 'installed', { projectId });
        }
        
        return true;
    },
    
    /**
     * Uninstall widget from project
     * @param {string} widgetId
     * @param {string} projectId
     * @returns {Promise<boolean>} Success
     */
    uninstall: async function(widgetId, projectId) {
        // Check rules
        if (window.Rules) {
            const result = window.Rules.evaluate({
                action: 'widget.uninstall',
                target: widgetId,
                context: { projectId }
            });
            
            if (!result.allowed) {
                throw new Error(`Widget uninstall denied: ${result.reason}`);
            }
        }
        
        // Get project
        if (!window.DB) {
            throw new Error('Database not available');
        }
        
        const project = await window.DB.getProject(projectId);
        if (!project) {
            throw new Error(`Project not found: ${projectId}`);
        }
        
        // Remove widget from project
        project.widgets.installed = project.widgets.installed.filter(id => id !== widgetId);
        project.widgets.active = project.widgets.active.filter(id => id !== widgetId);
        
        await window.DB.saveProject(project);
        
        // Close all instances of this widget in this project
        const instances = this.getInstances(widgetId);
        for (const instance of instances) {
            if (instance.options && instance.options.projectId === projectId) {
                await this.close(instance.id);
            }
        }
        
        if (window.Debugger) {
            window.Debugger.logWidgetEvent(widgetId, 'uninstalled', { projectId });
        }
        
        return true;
    },
    
    // ============================================
    // Private Methods
    // ============================================
    
    /**
     * Validate widget structure
     * @param {object} widget
     * @returns {boolean}
     */
    _validateWidget: function(widget) {
        if (!widget.id || typeof widget.id !== 'string') {
            return false;
        }
        
        if (!widget.name || typeof widget.name !== 'string') {
            return false;
        }
        
        if (!widget.version || typeof widget.version !== 'string') {
            return false;
        }
        
        if (widget.permissions && !Array.isArray(widget.permissions)) {
            return false;
        }
        
        if (widget.actions && typeof widget.actions !== 'object') {
            return false;
        }
        
        return true;
    },
    
    /**
     * Generate ID (fallback)
     * @returns {string}
     */
    _generateId: function() {
        return 'id-' + Date.now() + '-' + Math.random().toString(36).substring(2, 9);
    }
};

// Auto-initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.Widgets.init());
} else {
    window.Widgets.init();
}

