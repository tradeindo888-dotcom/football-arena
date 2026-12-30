insert into public.categories (slug, name) values
 ('transfer-center','Transfer Center'),
 ('match-results','Match Results'),
 ('club-news','Club News'),
 ('player-news','Player News'),
 ('supporter-voices','Supporter Voices'),
 ('analysis-predictions','Analysis & Predictions');

insert into public.articles (slug, title, excerpt, content, category_id, is_featured) values
 ('manchester-united-cari-striker',
  'Manchester United Mencari Striker Baru',
  'Man United dikabarkan sedang membidik striker top Eropa.',
  'Manchester United dilaporkan tengah mempertimbangkan beberapa nama striker untuk bursa transfer berikutnya. Manajemen ingin memperkuat lini depan setelah performa inkonsisten musim ini.',
  (select id from public.categories where slug='transfer-center'), true),
 ('real-madrid-vs-barcelona-preview',
  'Real Madrid vs Barcelona: El Clasico',
  'Preview pertandingan paling ditunggu akhir pekan ini.',
  'El Clasico selalu menyajikan drama. Kedua tim datang dengan kondisi berbeda. Madrid tanpa beberapa pemain kunci, sementara Barcelona berusaha bangkit.',
  (select id from public.categories where slug='analysis-predictions'), true);

insert into public.polls (slug, question, is_active) values
 ('striker-terbaik-dunia','Siapa striker terbaik dunia saat ini?', true),
 ('pelatih-terbaik','Siapa pelatih terbaik dunia saat ini?', true);

insert into public.poll_options (poll_id, label, position) values
 ((select id from public.polls where slug='striker-terbaik-dunia'),'Erling Haaland',0),
 ((select id from public.polls where slug='striker-terbaik-dunia'),'Kylian Mbappe',1),
 ((select id from public.polls where slug='striker-terbaik-dunia'),'Harry Kane',2),
 ((select id from public.polls where slug='striker-terbaik-dunia'),'Victor Osimhen',3),
 ((select id from public.polls where slug='pelatih-terbaik'),'Pep Guardiola',0),
 ((select id from public.polls where slug='pelatih-terbaik'),'Carlo Ancelotti',1),
 ((select id from public.polls where slug='pelatih-terbaik'),'Jurgen Klopp',2),
 ((select id from public.polls where slug='pelatih-terbaik'),'Xabi Alonso',3);

insert into public.debates (slug, topic, description) values
 ('messi-vs-ronaldo','Messi vs Ronaldo: Siapa GOAT?','Debat abadi antara dua legenda sepak bola modern.'),
 ('var-merusak-sepakbola','Apakah VAR Merusak Sepak Bola?','Pendukung dan penentang VAR beradu argumen.');

insert into public.debate_options (debate_id, side_label, position) values
 ((select id from public.debates where slug='messi-vs-ronaldo'),'Messi',0),
 ((select id from public.debates where slug='messi-vs-ronaldo'),'Ronaldo',1),
 ((select id from public.debates where slug='var-merusak-sepakbola'),'Ya, VAR merusak',0),
 ((select id from public.debates where slug='var-merusak-sepakbola'),'Tidak, VAR membantu',1);

insert into public.supporter_messages (display_name, message, status, is_featured_home) values
 ('Andi','Terus berkembang Football Arena!','approved',true),
 ('Budi','Semangat untuk komunitas sepak bola Indonesia!','approved',true),
 ('Anonymous','Support Football Arena!','approved',true);