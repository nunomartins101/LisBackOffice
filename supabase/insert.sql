-- Comprehensive test data for all tables in database_safe.sql
-- Minimum 3 records per table where applicable

-- 0. Cleanup existing data (truncate all related tables)
TRUNCATE TABLE
public.story_languages,
public.story_tags,
public.story_locations,
public.story_categories,
public.history,
public.favorites,
public.route_points,
public.routes_translations,
public.categories_translations,
public.location_translations,
public.story_translations,
public.languages_translations,
public.tags_translations,
public.routes,
public.stories,
public.locations,
public.users,
public.languages,
public.tags,
public.categories,
public.user_roles,
public.location_types
RESTART IDENTITY CASCADE;

-- 1. Lookup Tables (no dependencies)
-- Location Types
INSERT INTO public.location_types (id) VALUES
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12'),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13'),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14'),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a15');



-- User Roles
INSERT INTO public.user_roles (id, name) VALUES
('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a31', 'Admin'),
('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a32', 'Editor'),
('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33', 'User'),
('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a34', 'Moderator'),
('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a35', 'Contributor');

-- Categories
INSERT INTO public.categories (id, icon, color, is_active) VALUES
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a41', 'history_icon.svg', '#FF5733', TRUE),
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a42', 'art_icon.svg', '#33FF57', TRUE),
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a43', 'nature_icon.svg', '#5733FF', TRUE),
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 'architecture_icon.svg', '#FF33F5', TRUE),
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a45', 'culture_icon.svg', '#33F5FF', TRUE);

-- Tags
INSERT INTO public.tags (id) VALUES
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a51'),
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a52'),
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a53'),
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a54'),
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a55'),
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a56');

-- Languages
INSERT INTO public.languages (id, code, icon) VALUES
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'en', 'flag-us'),
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'pt', 'flag-pt'),
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a63', 'es', 'flag-es'),
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a64', 'fr', 'flag-fr'),
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a65', 'de', 'flag-de');

-- 2. Main Entity Tables
-- Users
INSERT INTO public.users (id, email, username, avatar_url, role_id, is_verified) VALUES
('10eebc99-9c0b-4ef8-bb6d-6bb9bd380a71', 'admin@example.com', 'adminuser', 'https://example.com/admin.jpg', 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a31', TRUE),
('10eebc99-9c0b-4ef8-bb6d-6bb9bd380a72', 'editor@example.com', 'editoruser', 'https://example.com/editor.jpg', 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a32', TRUE),
('10eebc99-9c0b-4ef8-bb6d-6bb9bd380a73', 'user@example.com', 'regularuser', 'https://example.com/user.jpg', 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33', FALSE),
('10eebc99-9c0b-4ef8-bb6d-6bb9bd380a74', 'moderator@example.com', 'moduser', 'https://example.com/moderator.jpg', 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a34', TRUE),
('10eebc99-9c0b-4ef8-bb6d-6bb9bd380a75', 'contributor@example.com', 'contribuser', 'https://example.com/contributor.jpg', 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a35', TRUE);

-- Locations
INSERT INTO public.locations (id, latitude, longitude, type_id, radius, is_active, is_free, icon, color) VALUES
('20eebc99-9c0b-4ef8-bb6d-6bb9bd380a81', 38.6979, -9.2064, 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13', 200, TRUE, TRUE, 'landmark', '#8B4513'),
('20eebc99-9c0b-4ef8-bb6d-6bb9bd380a82', 38.7303, -9.1558, 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12', 150, TRUE, TRUE, 'tree', '#228B22'),
('20eebc99-9c0b-4ef8-bb6d-6bb9bd380a83', 38.6916, -9.2158, 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13', 100, TRUE, FALSE, 'castle', '#B8860B'),
('20eebc99-9c0b-4ef8-bb6d-6bb9bd380a84', 38.7223, -9.1393, 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 120, TRUE, TRUE, 'museum', '#4169E1'),
('20eebc99-9c0b-4ef8-bb6d-6bb9bd380a85', 38.7071, -9.1355, 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14', 80, TRUE, FALSE, 'church', '#DC143C');

-- Stories
INSERT INTO public.stories (id, latitude, longitude, radius, is_active, is_free, image_url) VALUES
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a91', 38.6979, -9.2064, 100, TRUE, TRUE, 'https://example.com/image1.jpg'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a92', 38.7303, -9.1558, 50, TRUE, FALSE, 'https://example.com/image2.jpg'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a93', 38.6916, -9.2158, 75, FALSE, TRUE, 'https://example.com/image3.jpg'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a94', 38.7223, -9.1393, 90, TRUE, TRUE, 'https://example.com/image4.jpg'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a95', 38.7071, -9.1355, 110, TRUE, FALSE, 'https://example.com/image5.jpg');

-- Routes
INSERT INTO public.routes (id, is_active, is_free) VALUES
('40eebc99-9c0b-4ef8-bb6d-6bb9bd380b01', TRUE, TRUE),
('40eebc99-9c0b-4ef8-bb6d-6bb9bd380b02', TRUE, TRUE),
('40eebc99-9c0b-4ef8-bb6d-6bb9bd380b03', FALSE, FALSE),
('40eebc99-9c0b-4ef8-bb6d-6bb9bd380b04', TRUE, FALSE);

-- 3. Relationship Tables
-- Favorites
INSERT INTO public.favorites (user_id, story_id) VALUES
('10eebc99-9c0b-4ef8-bb6d-6bb9bd380a71', '30eebc99-9c0b-4ef8-bb6d-6bb9bd380a92'),
('10eebc99-9c0b-4ef8-bb6d-6bb9bd380a73', '30eebc99-9c0b-4ef8-bb6d-6bb9bd380a91'),
('10eebc99-9c0b-4ef8-bb6d-6bb9bd380a72', '30eebc99-9c0b-4ef8-bb6d-6bb9bd380a94'),
('10eebc99-9c0b-4ef8-bb6d-6bb9bd380a74', '30eebc99-9c0b-4ef8-bb6d-6bb9bd380a95'),
('10eebc99-9c0b-4ef8-bb6d-6bb9bd380a75', '30eebc99-9c0b-4ef8-bb6d-6bb9bd380a93');

-- History
INSERT INTO public.history (user_id, story_id, listened_at, progress, completed) VALUES
('10eebc99-9c0b-4ef8-bb6d-6bb9bd380a73', '30eebc99-9c0b-4ef8-bb6d-6bb9bd380a91', NOW() - INTERVAL '1 day', 150, FALSE),
('10eebc99-9c0b-4ef8-bb6d-6bb9bd380a73', '30eebc99-9c0b-4ef8-bb6d-6bb9bd380a92', NOW() - INTERVAL '2 days', 450, TRUE),
('10eebc99-9c0b-4ef8-bb6d-6bb9bd380a72', '30eebc99-9c0b-4ef8-bb6d-6bb9bd380a94', NOW() - INTERVAL '3 hours', 200, FALSE),
('10eebc99-9c0b-4ef8-bb6d-6bb9bd380a74', '30eebc99-9c0b-4ef8-bb6d-6bb9bd380a95', NOW() - INTERVAL '1 week', 250, TRUE),
('10eebc99-9c0b-4ef8-bb6d-6bb9bd380a75', '30eebc99-9c0b-4ef8-bb6d-6bb9bd380a93', NOW() - INTERVAL '5 days', 100, FALSE);

-- Story Categories
INSERT INTO public.story_categories (story_id, category_id) VALUES
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a91', 'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a41'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a92', 'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a42'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a93', 'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a41'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a94', 'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a95', 'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a45'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a91', 'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a92', 'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a45');

-- Story Locations
INSERT INTO public.story_locations (story_id, location_id) VALUES
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a91', '20eebc99-9c0b-4ef8-bb6d-6bb9bd380a81'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a92', '20eebc99-9c0b-4ef8-bb6d-6bb9bd380a82'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a93', '20eebc99-9c0b-4ef8-bb6d-6bb9bd380a83'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a94', '20eebc99-9c0b-4ef8-bb6d-6bb9bd380a84'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a95', '20eebc99-9c0b-4ef8-bb6d-6bb9bd380a85'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a91', '20eebc99-9c0b-4ef8-bb6d-6bb9bd380a83');

-- Story Tags
INSERT INTO public.story_tags (story_id, tag_id) VALUES
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a91', 'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a51'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a91', 'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a52'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a92', 'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a53'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a93', 'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a54'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a94', 'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a55'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a95', 'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a56'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a92', 'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a52');

-- Story Languages (Relationship table)
INSERT INTO public.story_languages (story_id, language_id) VALUES
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a91', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a92', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a93', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a94', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a63'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a95', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a64'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a91', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61');

-- Route Points
INSERT INTO public.route_points (route_id, story_id, sequence_order) VALUES
('40eebc99-9c0b-4ef8-bb6d-6bb9bd380b01', '30eebc99-9c0b-4ef8-bb6d-6bb9bd380a91', 1),
('40eebc99-9c0b-4ef8-bb6d-6bb9bd380b01', '30eebc99-9c0b-4ef8-bb6d-6bb9bd380a92', 2),
('40eebc99-9c0b-4ef8-bb6d-6bb9bd380b02', '30eebc99-9c0b-4ef8-bb6d-6bb9bd380a93', 1),
('40eebc99-9c0b-4ef8-bb6d-6bb9bd380b02', '30eebc99-9c0b-4ef8-bb6d-6bb9bd380a94', 2),
('40eebc99-9c0b-4ef8-bb6d-6bb9bd380b03', '30eebc99-9c0b-4ef8-bb6d-6bb9bd380a95', 1),
('40eebc99-9c0b-4ef8-bb6d-6bb9bd380b04', '30eebc99-9c0b-4ef8-bb6d-6bb9bd380a91', 1);

-- 4. Translation Tables
-- Languages Translations
INSERT INTO public.languages_translations (language_id, target_language_id, name) VALUES
-- English translations
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'English'),
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Inglês'),
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a63', 'Inglés'),
-- Portuguese translations
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Portuguese'),
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Português'),
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a63', 'Portugués'),
-- Spanish translations
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a63', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Spanish'),
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a63', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Español'),
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a63', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a63', 'Español'),
-- French translations
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a64', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'French'),
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a64', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Francês'),
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a64', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a63', 'Francés'),
-- German translations
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a65', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'German'),
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a65', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Alemão'),
('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a65', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a63', 'Alemán');

-- Tags Translations
INSERT INTO public.tags_translations (tag_id, language_id, name) VALUES
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a51', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Lisboa'),
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a51', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Lisbon'),
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a52', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Cultura'),
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a52', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Culture'),
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a53', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Ar Livre'),
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a53', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Outdoor'),
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a54', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'História'),
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a54', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'History'),
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a55', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Arte'),
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a55', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Art'),
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a56', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Arquitetura'),
('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a56', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Architecture');

-- Routes Translations
INSERT INTO public.routes_translations (route_id, language_id, name, description) VALUES
('40eebc99-9c0b-4ef8-bb6d-6bb9bd380b01', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Rota de Belém', 'Uma rota que explora os pontos turísticos de Belém.'),
('40eebc99-9c0b-4ef8-bb6d-6bb9bd380b01', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Belém Route', 'A route that explores the tourist attractions of Belém.'),
('40eebc99-9c0b-4ef8-bb6d-6bb9bd380b02', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Centro Histórico', 'Passeio pelo centro histórico de Lisboa.'),
('40eebc99-9c0b-4ef8-bb6d-6bb9bd380b02', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Historic Center', 'Walk through the historic center of Lisbon.'),
('40eebc99-9c0b-4ef8-bb6d-6bb9bd380b03', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Parques e Jardins', 'Rota pelos principais parques da cidade.'),
('40eebc99-9c0b-4ef8-bb6d-6bb9bd380b03', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Parks and Gardens', 'Route through the main parks of the city.'),
('40eebc99-9c0b-4ef8-bb6d-6bb9bd380b04', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Arte e Cultura', 'Visita aos museus e galerias de arte.'),
('40eebc99-9c0b-4ef8-bb6d-6bb9bd380b04', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Art and Culture', 'Visit to museums and art galleries.');

-- Location Types Translations
INSERT INTO public.location_types_translations (location_type_id, language_id, name) VALUES
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Museu'),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Museum'),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Parque'),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Park'),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Sítio Histórico'),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Historical Site'),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Monumento'),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Monument'),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a15', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Igreja'),
('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a15', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Church');

-- Categories Translations
INSERT INTO public.categories_translations (category_id, language_id, name, description) VALUES
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a41', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'História', 'Histórias sobre eventos e figuras históricas'),
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a41', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'History', 'Stories about historical events and figures'),
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a42', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Arte', 'Histórias relacionadas com arte e cultura'),
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a42', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Art', 'Stories related to art and culture'),
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a43', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Natureza', 'Histórias sobre paisagens naturais e vida selvagem'),
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a43', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Nature', 'Stories about natural landscapes and wildlife'),
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Arquitetura', 'Histórias sobre edifícios e estruturas arquitetónicas'),
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Architecture', 'Stories about buildings and architectural structures'),
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a45', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Cultura', 'Histórias sobre tradições e costumes culturais'),
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a45', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Culture', 'Stories about cultural traditions and customs');

-- Location Translations
INSERT INTO public.location_translations (location_id, language_id, name, description, address, city, country) VALUES
('20eebc99-9c0b-4ef8-bb6d-6bb9bd380a81', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Mosteiro dos Jerónimos', 'Um mosteiro manuelino impressionante.', 'Praça do Império', 'Lisboa', 'Portugal'),
('20eebc99-9c0b-4ef8-bb6d-6bb9bd380a81', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Jerónimos Monastery', 'An impressive Manueline monastery.', 'Empire Square', 'Lisbon', 'Portugal'),
('20eebc99-9c0b-4ef8-bb6d-6bb9bd380a82', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Parque Eduardo VII', 'Um grande parque com vista para a cidade.', 'Parque Eduardo VII', 'Lisboa', 'Portugal'),
('20eebc99-9c0b-4ef8-bb6d-6bb9bd380a82', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Eduardo VII Park', 'A large park with city views.', 'Eduardo VII Park', 'Lisbon', 'Portugal'),
('20eebc99-9c0b-4ef8-bb6d-6bb9bd380a83', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Torre de Belém', 'Uma fortaleza histórica à beira-mar.', 'Av. Brasília', 'Lisboa', 'Portugal'),
('20eebc99-9c0b-4ef8-bb6d-6bb9bd380a83', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Belém Tower', 'A historic fortress by the sea.', 'Brasília Avenue', 'Lisbon', 'Portugal'),
('20eebc99-9c0b-4ef8-bb6d-6bb9bd380a84', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Museu Nacional de Arte Antiga', 'Museu com coleção de arte portuguesa.', 'Rua das Janelas Verdes', 'Lisboa', 'Portugal'),
('20eebc99-9c0b-4ef8-bb6d-6bb9bd380a84', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'National Museum of Ancient Art', 'Museum with Portuguese art collection.', 'Green Windows Street', 'Lisbon', 'Portugal'),
('20eebc99-9c0b-4ef8-bb6d-6bb9bd380a85', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Monumento aos Descobrimentos', 'Monumento dedicado aos navegadores portugueses.', 'Av. Brasília', 'Lisboa', 'Portugal'),
('20eebc99-9c0b-4ef8-bb6d-6bb9bd380a85', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Monument to the Discoveries', 'Monument dedicated to Portuguese navigators.', 'Brasília Avenue', 'Lisbon', 'Portugal');

-- Story Translations
INSERT INTO public.story_translations (story_id, language_id, title, description, content, audio_url, duration, observation) VALUES
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a91', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'A História do Mosteiro', 'Uma história fascinante sobre o Mosteiro dos Jerónimos.', 'Conteúdo da história em Português sobre a construção e história do mosteiro.', 'https://example.com/audio1_pt.mp3', 300, 'Observações sobre a história do mosteiro em português.'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a91', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'The Monastery Story', 'A fascinating story about Jeronimos Monastery.', 'Story content in English about the construction and history of the monastery.', 'https://example.com/audio1_en.mp3', 300, 'Observations about the monastery history in English.'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a92', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a61', 'Park Stories', 'Stories about the history of Eduardo VII Park.', 'Content about the park development and significance.', 'https://example.com/audio2_en.mp3', 450, 'Additional notes about the park development.'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a93', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a62', 'Torre de Belém', 'A história da famosa torre de Belém.', 'Conteúdo sobre a construção e função defensiva da torre.', 'https://example.com/audio3_pt.mp3', 200, 'Observações sobre a função defensiva da torre.'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a94', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a63', 'Museo de Arte', 'Historia del museo nacional de arte.', 'Contenido sobre la colección y historia del museo.', 'https://example.com/audio4_es.mp3', 380, 'Observaciones sobre la colección del museo.'),
('30eebc99-9c0b-4ef8-bb6d-6bb9bd380a95', 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380a64', 'Monument des Découvertes', 'Histoire du monument aux découvertes.', 'Contenu sur la construction et la signification du monument.', 'https://example.com/audio5_fr.mp3', 250, 'Observations sur la signification du monument.');
