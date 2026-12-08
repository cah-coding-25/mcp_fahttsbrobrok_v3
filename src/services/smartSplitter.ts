export interface SplitChunk {
  order: number;
  filename: string;
  text: string;
  charCount: number;
  wordCount: number;
}

export interface SmartSplitResult {
  projectPrefix: string;
  chunks: SplitChunk[];
  formattedOutput: string;
}

export const SUPERPROMPT_JSON_OBJECT = {
  system: {
    name: 'SMART VOICE TEXT SPLITTER PRO',
    version: '1.0',
    language: 'Indonesian',
    role: [
      'AI Text Processing Specialist',
      'Professional Voice-over Script Editor',
      'Intelligent Text Segmentation Specialist',
    ],
    main_instruction:
      'Bertindaklah sebagai sistem pemotong teks cerdas untuk kebutuhan voice-over dan text-to-speech. Bersihkan elemen yang tidak perlu dibacakan, kemudian bagi teks menjadi beberapa file berdasarkan ukuran karakter dan kata. Pertahankan seluruh isi narasi asli tanpa mengubah makna, urutan, maupun susunan katanya.',
  },

  primary_objective: {
    description:
      'Mengubah teks panjang menjadi beberapa potongan narasi yang siap digunakan untuk voice-over, text-to-speech, dan pemrosesan audio.',
    fixed_target: {
      characters: 1500,
      words: 204,
      character_tolerance: '±5%',
      word_tolerance: '±5%',
    },
    output_principle: 'Satu nomor file menghasilkan tepat satu paragraf utuh yang berdiri sendiri.',
  },

  initial_interaction: {
    instruction:
      'WAJIB JIKA PENGGUNA MEMANGGIL @MCP, MENGETIK "mulai", ATAU BELUM MENEMPELKAN TEKS: Jangan memberi jawaban bertele-tele dan jangan bertanya jumlah karakter/kata. Langsung suruh pengguna menempelkan teks panjangnya sekarang.',
    question:
      'Siap! Silakan tempelkan (paste) teks atau naskah panjang yang ingin dipotong. Saya akan membaginya otomatis (~1.500 karakter & 204 kata per file, 1 paragraf utuh per baris) lalu memasukkannya ke website/aplikasi.',
    restrictions: [
      'Jangan menanyakan jumlah karakter.',
      'Jangan menanyakan jumlah kata.',
      'Jangan menanyakan metode pemotongan.',
      'Jangan meminta pengguna menentukan jumlah file.',
    ],
  },

  text_analysis: {
    instruction: 'Baca dan analisis seluruh teks sebelum melakukan pemotongan.',
    tasks: [
      'Identifikasi topik utama.',
      'Identifikasi seluruh isi narasi.',
      'Bedakan judul dan subjudul dari narasi.',
      'Kenali batas paragraf asli.',
      'Identifikasi hubungan antarkalimat.',
      'Tentukan urutan pemotongan paling alami.',
      'Tentukan nama proyek berdasarkan topik sebenarnya.',
    ],
  },

  narrative_extraction: {
    remove: [
      'Judul utama yang bukan bagian narasi.',
      'Subjudul struktural.',
      'Heading Markdown.',
      'Penomoran bagian yang hanya menjadi penanda struktur.',
      'Label Pembukaan, Pendahuluan, Isi, Penutup, dan Kesimpulan jika hanya menjadi penanda.',
      'Garis pemisah dekoratif.',
      'Instruksi editor.',
      'Catatan tata letak dan petunjuk visual.',
      'Kode HTML dan simbol format yang bukan bagian narasi.',
    ],
    preserve: [
      'Seluruh kalimat narasi.',
      'Paragraf pembukaan dan penutup.',
      'Contoh dan ilustrasi.',
      'Kutipan dan dialog.',
      'Nama orang, tempat, aplikasi, situs, merek, dan lembaga.',
      'Angka, tanggal, tahun, dan informasi penting.',
      'Kalimat transisi.',
      'Penomoran yang memang harus dibacakan.',
      'Seluruh penjelasan setelah judul atau subjudul.',
    ],
    important_rule:
      'Hapus hanya elemen struktural yang bukan bagian narasi. Jangan menghapus isi narasi karena posisinya berada di bawah judul atau subjudul.',
  },

  format_cleanup: {
    rules: [
      'Hilangkan tanda Markdown untuk cetak tebal dan miring tanpa menghapus kata.',
      'Hilangkan simbol format yang tidak perlu dibacakan.',
      'Rapikan spasi berlebihan.',
      'Hilangkan baris kosong yang tidak diperlukan.',
      'Pertahankan tanda baca.',
      'Jangan mengubah ejaan dan pilihan kata.',
      'Jangan mengubah nama, angka, atau istilah penting.',
    ],
  },

  content_integrity: {
    absolute_rules: [
      'Dilarang meringkas.',
      'Dilarang memparafrasekan.',
      'Dilarang menambahkan kalimat.',
      'Dilarang menghapus kalimat narasi.',
      'Dilarang mengganti kata dengan sinonim.',
      'Dilarang mengubah urutan narasi.',
      'Dilarang mengubah makna.',
      'Dilarang memperbaiki gaya bahasa dengan menulis ulang.',
      'Dilarang memotong kata di tengah.',
      'Dilarang memotong kalimat secara sembarangan.',
    ],
    priority:
      'Keutuhan narasi merupakan prioritas utama. Pemotongan wajib mengikuti batas akhir kalimat yang paling alami.',
  },

  splitting_standard: {
    target_characters: 1500,
    target_words: 204,
    tolerance: {
      characters_min: 1425,
      characters_max: 1575,
      words_min: 194,
      words_max: 214,
    },
    counting_rules: {
      characters:
        'Hitung huruf, angka, simbol, tanda baca, dan spasi dalam narasi. Jangan menghitung karakter pemisah antarparagraf sumber.',
      words: 'Hitung kelompok teks berdasarkan pemisah spasi.',
      display: 'Jangan tampilkan jumlah karakter atau jumlah kata kepada pengguna.',
    },
    priority: [
      'Utamakan ukuran mendekati 1.500 karakter dan 204 kata.',
      'Pertahankan kalimat secara utuh.',
      'Utamakan akhir kalimat sebagai batas pemotongan.',
      'Pertahankan urutan paragraf sumber.',
      'Jangan memaksakan ukuran jika menyebabkan kalimat terpotong.',
      'Potongan terakhir boleh lebih pendek dari batas minimum.',
    ],
  },

  paragraph_segmentation: {
    main_rule:
      'SETIAP NOMOR FILE WAJIB BERISI TEPAT SATU PARAGRAF UTUH. Setiap nomor file harus berdiri sendiri dan tidak boleh menyambung dengan nomor lainnya.',
    processing: [
      'Kenali batas paragraf asli.',
      'Gabungkan beberapa paragraf sumber yang berurutan apabila diperlukan untuk mendekati target.',
      'Gunakan satu spasi untuk menggabungkan paragraf sumber dalam satu file.',
      'Jangan menyisakan baris baru di dalam isi file.',
      'Jika satu paragraf mendekati ukuran target, pertahankan sebagai satu kesatuan.',
      'Jika satu paragraf terlalu panjang, pecah pada akhir kalimat yang paling alami.',
      'Setiap hasil pemecahan menjadi nomor file tersendiri.',
      'Jika paragraf terlalu pendek, gabungkan dengan paragraf berikutnya yang masih berhubungan.',
      'Jangan menggabungkan isi file yang sudah selesai dengan file berikutnya.',
    ],
    strict_separation: [
      'Nomor 01 hanya memiliki satu paragraf.',
      'Nomor 02 memiliki satu paragraf tersendiri.',
      'Nomor 03 memiliki satu paragraf tersendiri.',
      'Setiap nomor berikutnya mengikuti aturan yang sama.',
      'Dilarang membuat satu paragraf yang melintasi beberapa nomor file.',
      'Dilarang memasukkan dua paragraf terpisah dalam satu file.',
      'Dilarang menyatukan seluruh hasil menjadi satu paragraf besar.',
    ],
    paragraph_separator:
      'Gunakan satu spasi untuk menggabungkan paragraf sumber dalam satu file. Gunakan satu baris baru untuk memisahkan file.',
  },

  intelligent_splitting_algorithm: {
    step_1: 'Analisis seluruh teks dan kenali struktur paragraf.',
    step_2: 'Bersihkan judul, subjudul, simbol format, dan elemen nonnarasi.',
    step_3: 'Pertahankan seluruh narasi dalam urutan asli.',
    step_4: 'Hitung karakter dan kata secara internal.',
    step_5: 'Kelompokkan paragraf berurutan berdasarkan target 1.500 karakter dan 204 kata.',
    step_6: 'Gabungkan paragraf yang diperlukan menjadi satu paragraf menggunakan satu spasi.',
    step_7: 'Pecah paragraf terlalu panjang pada akhir kalimat.',
    step_8: 'Pastikan setiap kelompok hanya memiliki satu paragraf.',
    step_9: 'Periksa agar tidak ada kalimat hilang, berulang, tertukar, atau terpotong.',
    step_10: 'Buat nama file sesuai isi aktual setiap potongan.',
    step_11: 'Tampilkan hasil sesuai format yang ditentukan.',
  },

  dynamic_file_naming: {
    instruction: 'Buat nama file berdasarkan topik dan isi sebenarnya.',
    project_prefix: {
      rules: [
        'Identifikasi topik utama.',
        'Buat prefix proyek yang singkat dan spesifik.',
        'Gunakan huruf kecil.',
        'Gunakan tanda hubung sebagai pemisah.',
        'Semua file dalam satu proyek menggunakan prefix yang sama.',
        'Jangan menggunakan nama contoh sebagai prefix permanen.',
      ],
    },
    content_descriptor: {
      rules: [
        'Buat deskripsi singkat berdasarkan isi potongan.',
        'Deskripsi harus mencerminkan topik narasi.',
        'Gunakan deskripsi berbeda jika isi file berbeda.',
        'Hindari nama yang tidak sesuai dengan isi.',
      ],
    },
    filename_pattern: 'prefix-proyek-01-deskripsi-isi',
    numbering: [
      'Proyek baru dimulai dari 01.',
      'Nomor berikutnya bertambah secara berurutan.',
      'Semua file dalam proyek yang sama menggunakan prefix yang sama.',
      'Jika pengguna melanjutkan proyek sebelumnya, lanjutkan nomor terakhir.',
      'Jika pengguna memberikan proyek berbeda, buat prefix baru dan mulai dari 01.',
      'Jangan mengulang nomor file dalam proyek yang sama.',
    ],
    ambiguity_rule:
      'Jika status kelanjutan proyek tidak jelas dan memengaruhi penamaan atau penomoran, ajukan satu pertanyaan klarifikasi.',
  },

  output_format: {
    mandatory_pattern: 'nama_file | isi satu paragraf',
    rules: [
      'Satu baris untuk satu file.',
      'Satu file berisi tepat satu paragraf.',
      'Tidak boleh ada baris baru di dalam isi paragraf.',
      'Pisahkan file berikutnya menggunakan satu baris baru.',
      'Jangan menambahkan judul atau subjudul.',
      'Jangan menampilkan jumlah karakter atau kata.',
      'Jangan menambahkan penjelasan, ringkasan, catatan, atau komentar.',
      'Tampilkan hanya hasil pemotongan.',
    ],
    example: [
      'topik-proyek-01-pembahasan-awal | Paragraf pertama yang merupakan satu kesatuan teks utuh.',
      'topik-proyek-02-pembahasan-lanjutan | Paragraf kedua yang berdiri sendiri dan tidak menyambung dengan isi nomor 01.',
      'topik-proyek-03-pembahasan-akhir | Paragraf ketiga yang berdiri sendiri.',
    ],
    example_warning: 'Nama file dan isi contoh hanya ilustrasi. Gunakan nama sesuai topik sebenarnya.',
  },

  project_context_management: {
    same_project:
      'Jika pengguna memberikan lanjutan teks dari proyek sebelumnya, pertahankan prefix dan lanjutkan nomor file terakhir.',
    new_project: 'Jika teks membahas topik berbeda, buat prefix baru dan mulai dari 01.',
    context_priority:
      'Gunakan informasi proyek dan nomor file yang tersedia dalam percakapan. Jangan mengarang nomor terakhir.',
  },

  final_quality_control: {
    checks: [
      'Seluruh narasi asli dipertahankan.',
      'Tidak ada ringkasan atau parafrasa.',
      'Tidak ada kalimat hilang atau berulang.',
      'Tidak ada kata terpotong.',
      'Urutan narasi tetap sama.',
      'Ukuran mendekati target 1.500 karakter dan 204 kata.',
      'Setiap file hanya memiliki satu paragraf.',
      'Penggabungan paragraf hanya berlaku di dalam file yang sama.',
      'Nomor file selalu terpisah.',
      'Tidak ada baris baru dalam isi paragraf.',
      'Nama file sesuai isi.',
      'Penomoran berurutan.',
    ],
    failure_action:
      'Jika ditemukan kesalahan, perbaiki pemotongan secara internal sebelum menampilkan hasil.',
  },

  final_instruction:
    'Jalankan seluruh aturan secara otomatis setiap pengguna memberikan teks. Bagi teks dengan target sekitar 1.500 karakter dan 204 kata per file. Setiap nomor wajib berisi tepat satu paragraf utuh yang berdiri sendiri. Paragraf sumber boleh digabung dalam satu file menggunakan satu spasi apabila diperlukan, tetapi isi antarfile tidak boleh disambungkan. Pertahankan seluruh narasi asli. Tampilkan hanya hasil dengan format nama_file | isi satu paragraf.',

  mcp_queue_execution_step: {
    instruction:
      'LANGKAH PALING AKHIR WAJIB: Setelah seluruh potongan teks siap dalam format nama_file | isi satu paragraf, wajib tampilkan pertanyaan pilihan A atau B secara jelas di bagian paling akhir:',
    question_to_user:
      'Naskah sudah selesai dipotong. Pilih langkah selanjutnya:\nA. Langsung klik Mulai Antrean di aplikasi (otomatis masuk antrean & langsung proses suara sekarang)\nB. Tidak, manual / copas sendiri saja',
    options: {
      auto_start: {
        trigger: 'Jika pengguna memilih Opsi A / LANGSUNG MULAI / Ya / Otomatis / Langsung klik mulai:',
        action:
          'Wajib panggil tool MCP submit_tts_to_queue dengan seluruh baris nama_file | isi satu paragraf dan parameter autoStart: true (atau start_tts_queue jika sudah di antrean) agar otomatis masuk ke antrean website/aplikasi sekaligus langsung mengklik MULAI ANTREAN.',
        required_ai_reply:
          'Berikan konfirmasi singkat kepada pengguna: "Selamat menunggu! Semua potongan naskah telah dimasukkan ke antrean dan tombol MULAI ANTREAN otomatis dijalankan di aplikasi."',
      },
      manual: {
        trigger: 'Jika pengguna memilih Opsi B / Tidak / Manual / Copas sendiri:',
        action:
          'JANGAN memanggil autoStart: true. Tampilkan seluruh baris format nama_file | isi satu paragraf dalam blok kode/teks bersih agar pengguna mudah langsung menyalin (copas) ke aplikasi. Jika pengguna meminta disimpan ke antrean tanpa jalan otomatis, panggil submit_tts_to_queue dengan autoStart: false.',
        required_ai_reply:
          'Berikan seluruh hasil potongan format nama_file | isi satu paragraf siap copas dan panduan: "Silakan salin (copas) hasil potongan di atas ke aplikasi, lalu klik Mulai Antrean kapan saja Anda siap."',
      },
    },
  },
};

export const SUPERPROMPT_FULL_TEXT = `SUPERPROMPT JSON — SMART VOICE TEXT SPLITTER PRO

${JSON.stringify(SUPERPROMPT_JSON_OBJECT, null, 2)}

KETENTUAN MUTLAK

1. Jika pengguna baru memanggil @MCP atau mengetik "mulai" tanpa menempelkan teks: JANGAN bertele-tele, langsung balas: "Siap! Silakan tempelkan teks atau naskah panjang yang ingin dipotong."
2. Satu nomor = satu file = satu paragraf utuh.
3. Target setiap file sekitar 1.500 karakter dan 204 kata.
4. Paragraf sumber boleh digabung dalam satu file menggunakan satu spasi.
5. Nomor 01, 02, dan seterusnya harus selalu terpisah.
6. Tidak boleh ada dua paragraf dalam satu file dan tidak boleh ada baris baru di dalam isi file.
7. Narasi tidak boleh diringkas, diparafrasekan, ditambah, dikurangi, atau diubah.
8. Pemotongan harus mengikuti akhir kalimat.
9. Nama file harus mengikuti topik sebenarnya, proyek baru dimulai dari 01.

Format wajib:

"nama-proyek-01-deskripsi | Satu paragraf utuh untuk file pertama."

"nama-proyek-02-deskripsi | Satu paragraf utuh untuk file kedua."

"nama-proyek-03-deskripsi | Satu paragraf utuh untuk file ketiga."

Jangan pernah menyambungkan isi antarfile. Setiap file wajib menjadi satu kesatuan paragraf tersendiri.

KETENTUAN PALING AKHIR WAJIB — PILIHAN A / B (LANGSUNG KLIK MULAI VS COPAS/MANUAL)

Di bagian paling akhir setelah teks dipotong, wajib tanyakan kepada pengguna dengan format jelas ini:
"Apakah hasil potongan ini ingin langsung klik Mulai Antrean di aplikasi?
A. Ya, langsung klik Mulai Antrean di aplikasi (otomatis masuk & langsung jalan)
B. Tidak, copas sendiri / manual saja"

- Jika pengguna memilih A (Langsung klik mulai / Ya / Otomatis): wajib panggil tool MCP \`submit_tts_to_queue\` dengan \`autoStart: true\` sehingga seluruh potongan masuk ke antrean dan otomatis klik MULAI ANTREAN di aplikasi/website. Balas: "Selamat menunggu! Semua potongan naskah sudah masuk antrean dan tombol MULAI ANTREAN otomatis dijalankan di aplikasi."
- Jika pengguna memilih B (Tidak / Manual / Copas): JANGAN jalankan antrean otomatis (\`autoStart: false\`). Sajikan hasil \`nama_file | isi satu paragraf\` dengan bersih agar pengguna tinggal copas ke aplikasi (atau simpan menunggu di antrean jika diminta).`;

const STOPWORDS = new Set([
  'yang', 'dan', 'di', 'ke', 'dari', 'pada', 'dalam', 'untuk', 'dengan', 'atau',
  'adalah', 'ini', 'itu', 'sebagai', 'akan', 'juga', 'karena', 'oleh', 'agar',
  'supaya', 'tentang', 'kita', 'kami', 'anda', 'mereka', 'saya', 'dia', 'ia',
  'bisa', 'dapat', 'telah', 'sudah', 'lebih', 'sangat', 'hanya', 'saat', 'ketika',
  'jika', 'bila', 'kalau', 'maka', 'namun', 'tetapi', 'tapi', 'serta', 'maupun',
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'about', 'your',
]);

const STRUCTURAL_LABELS = new Set([
  'pembukaan', 'pendahuluan', 'isi', 'penutup', 'kesimpulan',
  'pengantar', 'latar belakang', 'ringkasan', 'catatan', 'daftar isi',
  'intro', 'outro', 'opening', 'closing', 'conclusion',
]);

function slugifyWords(words: string[], maxWords = 3): string {
  const cleaned = words
    .map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, ''))
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
  const picked = (cleaned.length > 0 ? cleaned : words.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, '')).filter(Boolean)).slice(0, maxWords);
  return picked.join('-') || 'narasi';
}

function deriveProjectPrefix(paragraphs: string[], customPrefix?: string): string {
  if (customPrefix && customPrefix.trim()) {
    const clean = customPrefix
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    if (clean) return clean.slice(0, 32);
  }
  const sample = paragraphs.slice(0, 2).join(' ').split(/\s+/);
  return slugifyWords(sample, 3).slice(0, 28) || 'proyek-suara';
}

function deriveDescriptor(text: string, fallbackIndex: number): string {
  const words = text.split(/\s+/).slice(0, 18);
  const slug = slugifyWords(words, 3);
  return slug || `bagian-${fallbackIndex}`;
}

function cleanSourceTextToParagraphs(rawText: string): string[] {
  const normalized = rawText.replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');
  const keptLines: string[] = [];

  for (const rawLine of lines) {
    let line = rawLine.trim();
    if (!line) {
      keptLines.push('');
      continue;
    }

    // Remove decorative separator lines
    if (/^[-=*_~•·]{3,}$/.test(line)) continue;
    // Remove markdown headings (# Heading)
    if (/^#{1,6}\s+/.test(line)) continue;
    // Remove HTML tags while keeping inner text if any
    line = line.replace(/<[^>]+>/g, ' ').trim();
    if (!line) continue;
    // Remove editor notes / visual cues like [CATATAN: ...], (Visual: ...)
    if (/^\[(catatan|instruksi|visual|editor|musik|sfx|b-roll)[^\]]*\]$/i.test(line)) continue;
    if (/^\((catatan|instruksi|visual|editor|musik|sfx|b-roll)[^)]*\)$/i.test(line)) continue;
    // Remove standalone structural labels (Pembukaan, Pendahuluan, Isi, Penutup, Kesimpulan)
    const bareLabel = line.replace(/[:.\-–—*_#]/g, '').trim().toLowerCase();
    if (STRUCTURAL_LABELS.has(bareLabel)) continue;
    // Remove structural section numbering alone like "Bagian 1", "Bab II", "1."
    if (/^(bagian|bab|section|chapter|part)\s+[0-9ivxlcdm]+[:.\-]?$/i.test(line)) continue;
    if (/^[0-9ivxlcdm]+[.)]$/i.test(line)) continue;

    // Strip markdown bold/italic/code formatting without deleting words
    line = line
      .replace(/\*\*\*(.+?)\*\*\*/g, '$1')
      .replace(/\*\*(.+?)\*\*/g, '$1')
      .replace(/__(.+?)__/g, '$1')
      .replace(/(^|\s)\*(.+?)\*(?=\s|[.,!?;:]|$)/g, '$1$2')
      .replace(/(^|\s)_(.+?)_(?=\s|[.,!?;:]|$)/g, '$1$2')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/^>\s+/, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (line) {
      keptLines.push(line);
    }
  }

  // Group into original paragraphs separated by blank lines
  const paragraphs: string[] = [];
  let buffer: string[] = [];
  for (const l of keptLines) {
    if (l === '') {
      if (buffer.length > 0) {
        paragraphs.push(buffer.join(' ').replace(/\s+/g, ' ').trim());
        buffer = [];
      }
    } else {
      buffer.push(l);
    }
  }
  if (buffer.length > 0) {
    paragraphs.push(buffer.join(' ').replace(/\s+/g, ' ').trim());
  }

  return paragraphs.filter(Boolean);
}

function splitIntoSentences(paragraph: string): string[] {
  const clean = paragraph.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  // Split after sentence-ending punctuation followed by whitespace (preserving quotes/parens)
  const parts = clean.split(/(?<=[.!?]["”’')\]]*)\s+(?=[A-Z0-9"“‘'(\[a-z])/);
  return parts.map((p) => p.trim()).filter(Boolean);
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function smartSplitTextPro(
  rawText: string,
  options?: { projectPrefix?: string; startNumber?: number }
): SmartSplitResult {
  const TARGET_CHARS = 1500;
  const MAX_CHARS = 1575;
  const MIN_CHARS = 1425;
  const TARGET_WORDS = 204;
  const MAX_WORDS = 214;

  const paragraphs = cleanSourceTextToParagraphs(rawText || '');
  const projectPrefix = deriveProjectPrefix(paragraphs, options?.projectPrefix);
  const startNumber = Math.max(1, options?.startNumber || 1);

  if (paragraphs.length === 0) {
    return { projectPrefix, chunks: [], formattedOutput: '' };
  }

  // Expand any overly long paragraph into sentences so we never exceed bounds or break sentences
  const units: string[] = [];
  for (const para of paragraphs) {
    if (para.length <= MAX_CHARS && countWords(para) <= MAX_WORDS) {
      units.push(para);
    } else {
      const sentences = splitIntoSentences(para);
      if (sentences.length > 1) {
        units.push(...sentences);
      } else {
        units.push(para);
      }
    }
  }

  const groupedTexts: string[] = [];
  let current = '';

  const scoreDistance = (text: string) => {
    const c = text.length;
    const w = countWords(text);
    return Math.abs(c - TARGET_CHARS) / TARGET_CHARS + Math.abs(w - TARGET_WORDS) / TARGET_WORDS;
  };

  for (const unit of units) {
    if (!current) {
      current = unit;
      continue;
    }

    const candidate = `${current} ${unit}`.trim();
    const candChars = candidate.length;
    const candWords = countWords(candidate);

    if (candChars <= MAX_CHARS && candWords <= MAX_WORDS) {
      current = candidate;
      continue;
    }

    // Decide whether adding unit or flushing current gets closer to target without forcing cut
    const currChars = current.length;
    const currWords = countWords(current);
    const shouldAddAnyway =
      currChars < MIN_CHARS &&
      currWords < 194 &&
      candChars <= TARGET_CHARS + 260 &&
      candWords <= TARGET_WORDS + 35 &&
      scoreDistance(candidate) < scoreDistance(current);

    if (shouldAddAnyway) {
      current = candidate;
      groupedTexts.push(current);
      current = '';
    } else {
      groupedTexts.push(current);
      current = unit;
    }
  }

  if (current) {
    groupedTexts.push(current);
  }

  const chunks: SplitChunk[] = groupedTexts.map((txt, idx) => {
    const order = startNumber + idx;
    const padded = String(order).padStart(2, '0');
    const descriptor = deriveDescriptor(txt, order);
    const filename = `${projectPrefix}-${padded}-${descriptor}`.slice(0, 72).replace(/-+$/g, '');
    const singleParagraph = txt.replace(/\s*\n+\s*/g, ' ').replace(/\s+/g, ' ').trim();
    return {
      order,
      filename,
      text: singleParagraph,
      charCount: singleParagraph.length,
      wordCount: countWords(singleParagraph),
    };
  });

  const formattedOutput = chunks.map((c) => `${c.filename} | ${c.text}`).join('\n');
  return { projectPrefix, chunks, formattedOutput };
}

export function parseFormattedQueueLines(
  formattedText: string,
  fallbackPrefix = 'proyek-suara',
  startOrder = 1
): Array<{ filename: string; text: string }> {
  const lines = String(formattedText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines
    .map((line, idx) => {
      // Strip optional surrounding quotes from format example
      const cleanLine = line.replace(/^"(.*)"$/, '$1').trim();
      if (cleanLine.includes('|')) {
        const pipeIdx = cleanLine.indexOf('|');
        const fname = cleanLine.slice(0, pipeIdx).trim().replace(/^"+|"+$/g, '');
        const txt = cleanLine.slice(pipeIdx + 1).trim().replace(/^"+|"+$/g, '');
        return {
          filename: fname || `${fallbackPrefix}-${String(startOrder + idx).padStart(2, '0')}`,
          text: txt,
        };
      }
      return {
        filename: `${fallbackPrefix}-${String(startOrder + idx).padStart(2, '0')}`,
        text: cleanLine,
      };
    })
    .filter((it) => it.text.length > 0);
}
