# My Cloudstax Site

Built with [Cloudstax Builder](https://github.com/cloudstax/builder)

## Deployment

### GitHub Pages
1. Push this folder to a GitHub repository
2. Go to Settings > Pages
3. Select "Deploy from a branch"
4. Choose `main` branch and `/ (root)` folder
5. Your site will be live at `https://yourusername.github.io/my-cloudstax-site/`

### Netlify
1. Drag and drop this folder to [Netlify Drop](https://app.netlify.com/drop)
2. Your site will be instantly deployed

### Vercel
1. Install Vercel CLI: `npm i -g vercel`
2. Run `vercel` in this folder
3. Follow the prompts

## Local Development

```bash
# Using Python
python -m http.server 8000

# Using Node.js
npx serve

# Using PHP
php -S localhost:8000
```

Then open http://localhost:8000

## Structure

```
my-cloudstax-site/
├── index.html          # Main page
├── css/
│   └── styles.css      # Custom styles
├── js/
│   ├── utils.js        # Utility functions
│   ├── widgets.js      # Widget system
│   ├── renderer.js     # Widget renderer
│   └── widget-config.js # Your widget configuration
├── manifest.json       # PWA manifest
└── README.md           # This file
```

---
Generated on 2026-01-12T00:38:12.108Z
