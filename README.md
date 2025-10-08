# LisBackOffice

Backoffice application for managing locations, routes, stories, and related content for a location-based application.

## 📋 Overview

LisBackOffice is a Next.js-based administrative interface that provides comprehensive management capabilities for:

- **Categories** - Organize locations by category
- **Locations** - Manage points of interest with multilingual content
- **Routes** - Create and manage walking/transit routes with elevation data
- **Stories** - Manage multimedia stories associated with locations
- **Users** - User management and permissions
- **Backups** - Database backup and restore functionality

The application integrates with Supabase for backend services and uses Valhalla for advanced routing features.

## 🚀 Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Supabase CLI (`npx supabase@latest`)
- Docker (optional, for containerized deployment)
- PowerShell (for Windows users running scripts)

## 📦 Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd LisBackOffice
```

### 2. Install dependencies

```bash
cd backoffice
npm install
```

### 3. Environment Setup

Copy the example environment file and configure your variables:

```powershell
cp env.example .env.local
```

Required environment variables:
- `NEXT_PUBLIC_SUPABASE_URL` - Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key (for server-side operations)
- `VALHALLA_API_URL` - Valhalla routing service URL (optional)

### 4. Database Setup

Initialize the Supabase database using the provided schema:

```bash
npx supabase@latest db push --db-url <your-database-url>
```

Or manually apply the schema from `supabase/database_safe.sql`.

## 🏃 How to Run

### Standard Development Mode

```bash
cd backoffice
npm run dev
```

The application will be available at `http://localhost:3000`

### Docker Deployment

For containerized deployment:

```powershell
# Setup Docker environment
.\backoffice\docker-setup.ps1

# Run the application
.\backoffice\docker-run.ps1

# View logs
.\backoffice\docker-logs.ps1

# Stop the application
.\backoffice\docker-stop.ps1
```

See [DOCKER_README.md](backoffice/DOCKER_README.md) for detailed Docker instructions.

### Production Build

```bash
cd backoffice
npm run build
npm run start
```

## 🧪 How to Test

### API Testing Scripts

The project includes various test scripts in the `backoffice/` directory:

```powershell
# Test backup API
node test-backup-api.js

# Test Valhalla routing integration
node test-valhalla.js

# Test route features
node test-route-features.js

# Test transit routing
node test-transit.js

# Test height/elevation data
node test-valhalla-height.js
```

### End-to-End Testing

The project uses Playwright for E2E testing:

```bash
cd backoffice
npm run test:e2e
```

Test files are located in `backoffice/tests/`.

## 📁 Project Structure

```
LisBackOffice/
├── backoffice/                 # Main Next.js application
│   ├── src/
│   │   ├── app/               # Next.js app router pages
│   │   │   ├── categories/    # Category management
│   │   │   ├── locations/     # Location management
│   │   │   ├── routes/        # Route management
│   │   │   ├── stories/       # Story management
│   │   │   ├── users/         # User management
│   │   │   ├── backup/        # Backup functionality
│   │   │   └── map/           # Map visualization
│   │   ├── components/        # Reusable React components
│   │   ├── contexts/          # React contexts (Auth, Sidebar)
│   │   ├── hooks/             # Custom React hooks
│   │   ├── lib/               # Utility functions and services
│   │   └── types/             # TypeScript type definitions
│   ├── public/                # Static assets
│   └── tests/                 # E2E tests
├── supabase/                  # Supabase configuration
│   ├── database_safe.sql      # Database schema
│   └── functions/             # Edge functions
└── README.md                  # This file
```

## 🔑 Key Features

### 🗺️ Route Management
- Integration with Valhalla for routing and elevation data
- Support for pedestrian and transit routes
- Automatic GPX file generation and storage
- Altitude charts and route visualization
- See [VALHALLA_ROUTE_IMPLEMENTATION.md](backoffice/VALHALLA_ROUTE_IMPLEMENTATION.md) for details

### 🎵 Media Management
- Audio file upload and processing (FLAC conversion)
- Image upload and optimization
- Multi-language text content support
- Cloud storage via Supabase Storage

### 💾 Backup & Restore
- Complete database backup functionality
- JSON export/import of all tables
- Secure storage in Supabase buckets

### 🌍 Multilingual Support
- Content management in multiple languages (Portuguese, English, Spanish)
- Language-specific text, audio, and metadata

## 📚 Documentation

Additional documentation files:

- [DOCKER_README.md](backoffice/DOCKER_README.md) - Docker deployment guide
- [VALHALLA_ROUTE_IMPLEMENTATION.md](backoffice/VALHALLA_ROUTE_IMPLEMENTATION.md) - Routing implementation details
- [TRANSIT_IMPLEMENTATION.md](backoffice/TRANSIT_IMPLEMENTATION.md) - Transit routing guide
- [AUDIO_RLS_SETUP.md](backoffice/AUDIO_RLS_SETUP.md) - Audio storage and RLS policies
- [VALIDATION_REPORT.md](VALIDATION_REPORT.md) - System validation report

## 🛠️ Technology Stack

- **Frontend**: Next.js 14+, React, TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **Backend**: Supabase (PostgreSQL, Storage, Auth)
- **Maps**: Leaflet, Mapbox
- **Routing**: Valhalla
- **Testing**: Playwright
- **Deployment**: Docker, Vercel (optional)

## 🔐 Authentication

The application uses Supabase Authentication with:
- Email/password login
- Row Level Security (RLS) for data protection
- Role-based access control

## 📝 License

[Specify your license here]

## 👥 Contributors

[Add contributors information]

## 🐛 Troubleshooting

### Common Issues

**Issue**: Supabase CLI not found
```powershell
# Install Supabase CLI
.\backoffice\install-supabase-cli.ps1
```

**Issue**: Missing service role key
```powershell
# Retrieve service key
.\backoffice\get-service-key.ps1
```

**Issue**: CORS errors with Valhalla
- See [VALHALLA_CORS_SOLUTION.md](backoffice/VALHALLA_CORS_SOLUTION.md)

## 📧 Support

For issues and questions, please open an issue in the repository.

