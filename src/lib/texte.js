// Übersetzungen der Einsatz-App. Eine Zeile je Text: Deutsch | Englisch | Türkisch | Arabisch
// {} steht für einen eingesetzten Wert (Name, Zahl, Uhrzeit). In der Übersetzung werden die Werte der
// Reihe nach eingesetzt; {1}, {2} … wählt einen bestimmten Wert (nicht genannte fallen weg, z. B. Plural-Endungen).
// Fehlt ein Text, bleibt er deutsch. Neue Texte unten anhängen.
const ROH = String.raw`
Einsatzleiter | Operations lead | Operasyon şefi | قائد العمليات
Gebietsleitung | Area management | Bölge yönetimi | إدارة المنطقة
Kontrollfahrer | Inspection driver | Kontrol sürücüsü | سائق التفتيش
Fahrer | Driver | Sürücü | السائق
Einsatzzentrale | Dispatch centre | Operasyon merkezi | مركز العمليات
Werkstatt | Workshop | Atölye | الورشة
Geschäftsführung | Management | Genel müdürlük | الإدارة العليا
Administrator | Administrator | Yönetici | المسؤول
Umfahren, Rest der Tour erledigen | Drive around it, finish the rest of the route | Etrafından dolaş, turun kalanını bitir | التفّ حوله وأكمل باقي الجولة
Warten, Klärung läuft | Wait, being sorted out | Bekle, çözülüyor | انتظر، جارٍ الحل
Objekt auslassen, Kunde wird informiert | Skip the property, customer will be informed | Mülkü atla, müşteriye bilgi verilecek | تخطَّ العقار، سيتم إبلاغ العميل
Hausmeister kommt in 10 Minuten | Caretaker arrives in 10 minutes | Kapıcı 10 dakika içinde geliyor | البواب سيصل خلال 10 دقائق
Schlüssel wird angefordert, Objekt auslassen | Key is being requested, skip the property | Anahtar isteniyor, mülkü atla | تم طلب المفتاح، تخطَّ العقار
Ruf mich an | Call me | Beni ara | اتصل بي
Komme sofort | Coming right away | Hemen geliyorum | قادم فورًا
Kollege ist unterwegs | A colleague is on the way | Bir meslektaş yolda | زميل في الطريق
Hindernis | Obstacle | Engel | عائق
Kein Zugang | No access | Giriş yok | لا يوجد دخول
Soforthilfe | Emergency help | Acil yardım | مساعدة فورية
Vorwarnung | Pre-warning | Ön uyarı | إنذار مسبق
Bereitschaft | Standby | Hazır bekleme | الاستعداد
Verbindlicher Einsatzruf | Binding call-out | Kesin göreve çağrı | استدعاء ملزم للعمل
Nur fegen | Sweep only | Sadece süpür | كنس فقط
Nur streuen | Grit only | Sadece tuzla | نثر الملح فقط
Fegen und streuen | Sweep and grit | Süpür ve tuzla | كنس ونثر الملح
Tanken und beladen | Refuel and load | Yakıt al ve yükle | التزود بالوقود والتحميل
Nur tanken | Refuel only | Sadece yakıt al | التزود بالوقود فقط
Nur beladen | Load only | Sadece yükle | التحميل فقط
Nichts | Nothing | Hiçbir şey | لا شيء
Sofort, Tour steht | Immediately, route is stopped | Hemen, tur durdu | فورًا، الجولة متوقفة
Heute nach dem Einsatz | Today after the operation | Bugün operasyondan sonra | اليوم بعد العملية
Kann warten | Can wait | Bekleyebilir | يمكن أن ينتظر
Salz | Salt | Tuz | ملح
Splitt | Grit | Mıcır | حصى
Granulat | Granules | Granül | حبيبات
Keins | None | Hiç | لا شيء
Trocken | Dry | Kuru | جاف
Nass | Wet | Islak | مبلل
Reifglätte | Hoarfrost | Kırağı | صقيع
Glatteis | Black ice | Buzlanma | جليد أسود
Schnee | Snow | Kar | ثلج
Schlüssel erforderlich | Key required | Anahtar gerekli | المفتاح مطلوب
Tor oder Tür verschlossen | Gate or door locked | Kapı kilitli | البوابة أو الباب مغلق
Fahrzeug parkt | Vehicle parked in the way | Araç park etmiş | مركبة متوقفة
Baustelle | Construction site | İnşaat alanı | موقع بناء
Sonstiges | Other | Diğer | أخرى
Fahrzeug | Vehicle | Araç | المركبة
Streuer | Spreader | Serpme makinesi | الناثرة
Schild | Plough blade | Kar küreği | شفرة الثلج
Standort | Depot | Şube | الفرع
Maschine | Machine | Makine | آلة
Nebel | Fog | Sis | ضباب
Regen | Rain | Yağmur | مطر
Schneeregen | Sleet | Karla karışık yağmur | مطر مع ثلج
Hagel | Hail | Dolu | برد
Gewitter | Thunderstorm | Fırtına | عاصفة رعدية
Amtliche Warnung des DWD | Official warning from DWD | DWD resmî uyarısı | تحذير رسمي من هيئة الأرصاد الألمانية
Wetter | Weather | Hava durumu | الطقس
Deutscher Wetterdienst | German Weather Service | Alman Meteoroloji Servisi | هيئة الأرصاد الألمانية
Keine amtliche Warnung | No official warning | Resmî uyarı yok | لا يوجد تحذير رسمي
Wetterdaten werden geladen | Loading weather data | Hava verileri yükleniyor | جارٍ تحميل بيانات الطقس
{} weitere Warnung{} | {1} more warning(s) | {1} uyarı daha | {1} تحذيرات أخرى
Vorhersage und Radar › | Forecast and radar › | Tahmin ve radar › | التوقعات والرادار ›
Für diesen Standort fehlen die Koordinaten (Backoffice → Standorte). | Coordinates are missing for this depot (Backoffice → Depots). | Bu şubenin koordinatları eksik (Backoffice → Şubeler). | إحداثيات هذا الفرع غير موجودة (المكتب الخلفي ← الفروع).
Keine Wetterdaten erreichbar. | No weather data available. | Hava verilerine ulaşılamıyor. | لا يمكن الوصول إلى بيانات الطقس.
Glätterisiko hoch | High risk of ice | Buzlanma riski yüksek | خطر الانزلاق مرتفع
Glätterisiko mittel | Medium risk of ice | Buzlanma riski orta | خطر الانزلاق متوسط
Glätterisiko gering | Low risk of ice | Buzlanma riski düşük | خطر الانزلاق منخفض
{} Uhr | {} | saat {} | الساعة {}
Befund | Findings | Tespit | النتائج
läuft | running | sürüyor | جارٍ
Jetzt {} °C, {} | Now {} °C, {} | Şu an {} °C, {} | الآن {} °م، {}
Einschätzung: {} | Assessment: {} | Değerlendirme: {} | التقييم: {}
Kontrollfahrt: {} | Inspection drive: {} | Kontrol turu: {} | جولة التفتيش: {}
Zeit | Time | Saat | الوقت
Temp. | Temp. | Sıcaklık | الحرارة
Niederschlag | Precipitation | Yağış | الهطول
Art | Type | Tür | النوع
Kein Fahrzeug | No vehicle | Araç yok | لا توجد مركبة
Fertig | Done | Bitti | منتهٍ
Ausn. | Exc. | İstisna | استثناء
Aktiv | Active | Aktif | نشط
Angekommen | Arrived | Vardı | وصل
Zugesagt | Confirmed | Onaylandı | تم التأكيد
Anfrage bei Gebietsleitung | Request with area management | Bölge yönetiminde talep | طلب لدى إدارة المنطقة
Zugestimmt | Approved | Onaylandı | تمت الموافقة
Nicht verfügbar | Not available | Müsait değil | غير متاح
Keine Antwort | No answer | Yanıt yok | لا يوجد رد
Gerufen | Called | Çağrıldı | تم الاستدعاء
Antwort offen | Awaiting answer | Yanıt bekleniyor | بانتظار الرد
Bereitschaft bestätigt | Standby confirmed | Hazır bekleme onaylandı | تم تأكيد الاستعداد
Vorwarnung gelesen | Pre-warning read | Ön uyarı okundu | تمت قراءة الإنذار المسبق
Empfohlen | Recommended | Önerildi | موصى به
Ruhe | Idle | Sakin | هدوء
{} (nach rechts schieben oder Eingabetaste) | {} (slide to the right or press Enter) | {} (sağa kaydır veya Enter'a bas) | {} (اسحب إلى اليمين أو اضغط Enter)
{} Objekte{} | {1} properties | {1} mülk | {1} عقارات
Min | min | dk | د
Std | h | sa | س
{} km | {} km | {} km | {} كم
ca. {} Min | approx. {} min | yaklaşık {} dk | حوالي {} دقيقة
schnellste Hilfe vor Ort (mobiles Team) | fastest help on site (mobile team) | yerinde en hızlı yardım (mobil ekip) | أسرع مساعدة في الموقع (الفريق المتنقل)
Werkstatt am Heimatstandort | Workshop at home depot | Ana şubedeki atölye | ورشة الفرع الأساسي
nach dem Einsatz am Heimatstandort | after the operation at the home depot | operasyondan sonra ana şubede | بعد العملية في الفرع الأساسي
Termin in der Werkstatt am Heimatstandort | Appointment at the home depot workshop | Ana şube atölyesinde randevu | موعد في ورشة الفرع الأساسي
Sofort | Immediately | Hemen | فورًا
Start | Start | Başlangıç | البدء
Uhr | o'clock | saat | الساعة
Bereithalten | Be on standby | Hazır bekle | كن مستعدًا
am Standort | at the depot | şubede | في الفرع
am ersten Objekt | at the first property | ilk mülkte | عند العقار الأول
Hinweis: | Note: | Not: | ملاحظة:
nach dem Einsatz: {}{} | after the operation: {}{} | operasyondan sonra: {}{} | بعد العملية: {}{}
Nein, nur fegen | No, sweep only | Hayır, sadece süpür | لا، كنس فقط
Hand | Hand | El | يدوي
Ja, Handstreuer füllen | Yes, fill the hand spreader | Evet, el serpicisini doldur | نعم، املأ الناثرة اليدوية
Ja, Streuer füllen | Yes, fill the spreader | Evet, serpme makinesini doldur | نعم، املأ الناثرة
Wann | When | Ne zaman | متى
Wo starten | Where to start | Nereden başla | من أين تبدأ
Am Standort | At the depot | Şubede | في الفرع
Direkt am ersten Objekt | Directly at the first property | Doğrudan ilk mülkte | مباشرة عند العقار الأول
Tätigkeit | Task | Görev | المهمة
bei {} Objekt{} laut Vertrag weniger, steht am Objekt | less at {1} propert(ies) per contract, shown at the property | sözleşmeye göre {1} mülkte daha az, mülkte yazıyor | أقل عند {1} عقار حسب العقد، مذكور عند العقار
Vorher beladen | Load beforehand | Önceden yükle | التحميل مسبقًا
Nach dem Einsatz | After the operation | Operasyondan sonra | بعد العملية
Hinweis der Leitung | Note from management | Yönetimin notu | ملاحظة من الإدارة
Objekte | Properties | Mülkler | العقارات
{} davon prüft der Kontrollfahrer | {} of them checked by the inspection driver | {} tanesini kontrol sürücüsü denetliyor | {} منها يفحصها سائق التفتيش
Achtung | Attention | Dikkat | انتباه
{} Objekt{} mit Reklamation vom letzten Einsatz | {1} propert(ies) with a complaint from the last operation | Son operasyondan şikâyetli {1} mülk | {1} عقار عليه شكوى من العملية الأخيرة
{} anrufen | Call {} | {} ara | اتصل بـ {}
Braucht dich | Needs you | Sana ihtiyaç var | يحتاجك
Im Einsatz und angefragt | In operation and requested | Operasyonda ve talep edildi | في العملية ومطلوب
Weitere Touren | More routes | Diğer turlar | جولات أخرى
Alle Touren | All routes | Tüm turlar | جميع الجولات
Für diesen Standort sind noch keine Touren angelegt. | No routes have been set up for this depot yet. | Bu şube için henüz tur oluşturulmadı. | لم يتم إنشاء جولات لهذا الفرع بعد.
Dir ist kein Standort zugeordnet. Bitte im Backoffice unter Benutzer einen Standort eintragen. | You are not assigned to a depot. Please add a depot under Users in the backoffice. | Sana bir şube atanmamış. Lütfen Backoffice'te Kullanıcılar altında şube gir. | لم يتم تعيين فرع لك. يرجى إضافة فرع في المكتب الخلفي تحت المستخدمين.
empfiehlt den Einsatz | recommends the operation | operasyonu öneriyor | يوصي بالعملية
Jetzt ausrufen | Call out now | Şimdi çağır | استدعِ الآن
Einsatz ausrufen | Call out operation | Operasyonu başlat | إطلاق العملية
Vorher anpassen | Adjust first | Önce düzenle | التعديل أولًا
Eigenmächtig ausrufen | Call out on your own authority | Kendi yetkinle başlat | الإطلاق بقرار ذاتي
Gebietsleitung antwortet nicht | Area management is not answering | Bölge yönetimi yanıt vermiyor | إدارة المنطقة لا ترد
Keine Antwort von {} seit {} Minuten. | No answer from {} for {} minutes. | {} kişisinden {} dakikadır yanıt yok. | لا رد من {} منذ {} دقيقة.
Du kannst den Einsatz eigenmächtig ausrufen. Das wird so dokumentiert. | You can call out the operation on your own authority. This will be documented. | Operasyonu kendi yetkinle başlatabilirsin. Bu kayda geçer. | يمكنك إطلاق العملية بقرار ذاتي. سيتم توثيق ذلك.
Warte auf Gebietsleitung | Waiting for area management | Bölge yönetimi bekleniyor | بانتظار إدارة المنطقة
Anfrage liegt bei {} | Request is with {} | Talep {} kişisinde | الطلب لدى {}
seit {} Min: {}. Kommt keine Antwort, kannst du nach 10 Minuten eigenmächtig ausrufen. | for {} min: {}. If there is no answer, you can call out on your own after 10 minutes. | {} dakikadır: {}. Yanıt gelmezse 10 dakika sonra kendi yetkinle başlatabilirsin. | منذ {} دقيقة: {}. إذا لم يصل رد، يمكنك الإطلاق بقرار ذاتي بعد 10 دقائق.
Gebietsleitung sagt nein | Area management says no | Bölge yönetimi hayır diyor | إدارة المنطقة ترفض
Touren wählen | Choose routes | Tur seç | اختر الجولات
Kontrollfahrt | Inspection drive | Kontrol turu | جولة التفتيش
Lage prüfen | Check the situation | Durumu kontrol et | تحقق من الوضع
Noch keine Kontrollfahrt in diesem Einsatz. | No inspection drive in this operation yet. | Bu operasyonda henüz kontrol turu yok. | لا توجد جولة تفتيش في هذه العملية بعد.
Kontrollfahrt anfragen | Request inspection drive | Kontrol turu iste | اطلب جولة تفتيش
angefragt, wartet auf | requested, waiting for | istendi, bekleniyor: | مطلوبة، بانتظار
läuft: | running: | sürüyor: | جارية:
Punkten | points | nokta | نقاط
Kontrollfahrt läuft | Inspection drive in progress | Kontrol turu sürüyor | جولة التفتيش جارية
Kontrollfahrt {}. | Inspection drive {}. | Kontrol turu {}. | جولة التفتيش {}.
Trotzdem Touren wählen | Choose routes anyway | Yine de tur seç | اختر الجولات على أي حال
Befund liegt vor | Findings available | Tespit mevcut | النتائج متوفرة
{} von {} Touren empfohlen. | {} of {} routes recommended. | {} / {} tur önerildi. | {} من {} جولات موصى بها.
Du kannst auch weitere oder alle wählen. | You can also choose more or all. | Daha fazlasını veya hepsini de seçebilirsin. | يمكنك أيضًا اختيار المزيد أو الكل.
Einsatz vorbereiten | Prepare operation | Operasyonu hazırla | جهّز العملية
Alles im Blick | All under control | Her şey kontrol altında | كل شيء تحت السيطرة
Keine offenen Empfehlungen. Du kannst jederzeit Touren wählen. | No open recommendations. You can choose routes at any time. | Açık öneri yok. İstediğin zaman tur seçebilirsin. | لا توجد توصيات مفتوحة. يمكنك اختيار الجولات في أي وقت.
Als Nächstes | Next | Sıradaki | التالي
Ruhig | Calm | Sakin | هادئ
Beobachten | Monitor | İzle | راقب
Einsatz empfohlen | Operation recommended | Operasyon önerildi | العملية موصى بها
Deine Einschätzung an die Gebietsleitung | Your assessment for area management | Bölge yönetimine değerlendirmen | تقييمك لإدارة المنطقة
Kontrolle | Inspection | Kontrol | التفتيش
Touren aktiv | Routes active | Aktif turlar | جولات نشطة
Auswertung | Evaluation | Değerlendirme | التقييم
Touren {} | Routes {} | Turlar {} | الجولات {}
{} Touren | {} routes | {} tur | {} جولات
Bereitschaft: | Standby: | Hazır bekleme: | الاستعداد:
keine Bereitschaft eingeteilt | no standby assigned | hazır bekleme atanmadı | لم يتم تعيين استعداد
Reklamationen | Complaints | Şikâyetler | الشكاوى
Reklamation erfassen | Record complaint | Şikâyet kaydet | سجّل شكوى
Bereitschaft einteilen | Assign standby | Hazır bekleme ata | عيّن الاستعداد
Touren rufen | Call routes | Turları çağır | استدعِ الجولات
Unterwegs | On the way | Yolda | في الطريق
Angefragt | Requested | İstendi | مطلوب
Start {} | Start {} | Başlangıç {} | البدء {}
angefragt von {}{} | requested by {}{} | {}{} tarafından istendi | طلبها {}{}
Kontrollfahrten | Inspection drives | Kontrol turları | جولات التفتيش
Noch nichts passiert. | Nothing has happened yet. | Henüz bir şey olmadı. | لم يحدث شيء بعد.
Ganzer Verlauf | Full history | Tüm geçmiş | السجل الكامل
Verlauf | History | Geçmiş | السجل
Entscheidung nötig | Decision needed | Karar gerekli | مطلوب قرار
Keine Einschätzung | No assessment | Değerlendirme yok | لا يوجد تقييم
Einsatzleiter {} | Operations lead {} | Operasyon şefi {} | قائد العمليات {}
Kontrolle: {} | Inspection: {} | Kontrol: {} | التفتيش: {}
Touren | Routes | Turlar | الجولات
Aktive Touren | Active routes | Aktif turlar | الجولات النشطة
Bewertung | Rating | Puanlama | التقييم
Offene Reklamationen | Open complaints | Açık şikâyetler | الشكاوى المفتوحة
Du entscheidest, ob und welcher Einsatz gefahren wird. Ausgerufen wird vom Einsatzleiter am Standort. | You decide whether and which operation runs. The operations lead at the depot calls it out. | Operasyonun yapılıp yapılmayacağına ve hangisinin yapılacağına sen karar verirsin. Başlatmayı şubedeki operasyon şefi yapar. | أنت تقرر ما إذا كانت العملية ستتم وأيّها. يطلقها قائد العمليات في الفرع.
Noch keine Standorte angelegt. | No depots set up yet. | Henüz şube oluşturulmadı. | لم يتم إنشاء فروع بعد.
Standorte | Depots | Şubeler | الفروع
antippen für Touren und Empfehlung | tap for routes and recommendation | turlar ve öneri için dokun | اضغط للجولات والتوصية
{} in diesem Einsatz | {} in this operation | bu operasyonda {} | {} في هذه العملية
Einsatz abschließen | Close operation | Operasyonu kapat | إنهاء العملية
Sichert alle Abläufe dieses Einsatzes und setzt die Touren für den nächsten Einsatz zurück. Nachweise, Fotos, Schäden und das Protokoll bleiben erhalten. | Saves all records of this operation and resets the routes for the next operation. Proofs, photos, damage reports and the log are kept. | Bu operasyonun tüm kayıtlarını saklar ve turları bir sonraki operasyon için sıfırlar. Kanıtlar, fotoğraflar, hasarlar ve kayıt defteri korunur. | يحفظ كل سجلات هذه العملية ويعيد ضبط الجولات للعملية القادمة. تبقى الإثباتات والصور والأضرار والسجل محفوظة.
Gerade ist keine Tour unterwegs. | No route is out right now. | Şu anda yolda tur yok. | لا توجد جولة في الطريق حاليًا.
wo jemand handeln muss, steht oben | where someone needs to act is shown at the top | birinin harekete geçmesi gereken yer üstte | ما يحتاج إلى إجراء يظهر في الأعلى
Einsatzbewertung | Operation rating | Operasyon puanı | تقييم العملية
automatisch nach Schulnoten | automatic, grades 1 to 6 | otomatik, 1–6 not sistemi | تلقائي، درجات من 1 إلى 6
alle Standorte | all depots | tüm şubeler | جميع الفروع
← Zurück zur Lage | ← Back to overview | ← Duruma geri dön | ← العودة إلى الوضع
Standort {} | Depot {} | Şube {} | الفرع {}
Keine offene Kontrollfahrt | No open inspection drive | Açık kontrol turu yok | لا توجد جولة تفتيش مفتوحة
Sobald der Einsatzleiter oder die Gebietsleitung eine Kontrollfahrt anfragt, erscheint sie hier mit deinen {} Kontrollpunkten. | As soon as the operations lead or area management requests an inspection drive, it appears here with your {} checkpoints. | Operasyon şefi veya bölge yönetimi kontrol turu istediğinde, {} kontrol noktanla burada görünür. | بمجرد أن يطلب قائد العمليات أو إدارة المنطقة جولة تفتيش، ستظهر هنا مع نقاط التفتيش الـ {} الخاصة بك.
Kontrollfahrt bestätigen | Confirm inspection drive | Kontrol turunu onayla | أكّد جولة التفتيش
Neue Anfrage | New request | Yeni talep | طلب جديد
Kontrollfahrt {} | Inspection drive {} | Kontrol turu {} | جولة التفتيش {}
{} bittet um eine Kontrollfahrt. Start {} Uhr, {} Kontrollpunkte auf deiner festen Route. An jedem Punkt: Foto und Belag. | {} asks for an inspection drive. Start {}, {} checkpoints on your fixed route. At each point: photo and surface. | {} kontrol turu istiyor. Başlangıç saat {}, sabit rotanda {} kontrol noktası. Her noktada: fotoğraf ve zemin durumu. | {} يطلب جولة تفتيش. البدء الساعة {}، {} نقاط تفتيش على مسارك الثابت. عند كل نقطة: صورة وحالة السطح.
Keine Kontrollpunkte angelegt | No checkpoints set up | Kontrol noktası oluşturulmadı | لم يتم إنشاء نقاط تفتيش
Für diesen Standort fehlen die Kontrollpunkte. Bitte im Backoffice anlegen lassen. | Checkpoints are missing for this depot. Please have them added in the backoffice. | Bu şubenin kontrol noktaları eksik. Lütfen Backoffice'te ekletin. | نقاط التفتيش لهذا الفرع غير موجودة. يرجى إضافتها في المكتب الخلفي.
Kunde: {} (Nachweis gebucht) | Customer: {} (proof booked) | Müşteri: {} (kanıt hizmeti alındı) | العميل: {} (الإثبات محجوز)
Kontrollfoto | Inspection photo | Kontrol fotoğrafı | صورة التفتيش
Foto {} | Photo {} | Fotoğraf {} | صورة {}
GPS {} | GPS {} | GPS {} | GPS {}
Neues Foto | New photo | Yeni fotoğraf | صورة جديدة
Foto aufnehmen | Take photo | Fotoğraf çek | التقط صورة
Punkt {} von {} | Point {} of {} | Nokta {} / {} | النقطة {} من {}
Foto als Nachweis | Photo as proof | Kanıt olarak fotoğraf | صورة كإثبات
Belag | Surface | Zemin durumu | حالة السطح
Alle Punkte erfasst | All points recorded | Tüm noktalar kaydedildi | تم تسجيل كل النقاط
Jetzt den Befund senden und die Touren markieren, die raus sollten. | Now send the findings and mark the routes that should go out. | Şimdi tespiti gönder ve çıkması gereken turları işaretle. | أرسل النتائج الآن وحدد الجولات التي يجب أن تخرج.
Befund senden | Send findings | Tespiti gönder | أرسل النتائج
Kunde | Customer | Müşteri | العميل
Foto | Photo | Fotoğraf | صورة
{} von {} Punkten | {} of {} points | {} / {} nokta | {} من {} نقاط
Feste Route | Fixed route | Sabit rota | المسار الثابت
antippen zum Ändern | tap to change | değiştirmek için dokun | اضغط للتغيير
In Ordnung | OK | Tamam | سليم
Nacharbeit läuft | Rework in progress | Düzeltme sürüyor | إعادة العمل جارية
Nacharbeit prüfen | Check rework | Düzeltmeyi kontrol et | افحص إعادة العمل
Nacharbeit freigegeben | Rework approved | Düzeltme onaylandı | تمت الموافقة على إعادة العمل
Reklamation | Complaint | Şikâyet | شكوى
Alle Touren sind zurück | All routes are back | Tüm turlar döndü | عادت جميع الجولات
Prioritätsobjekte beendeter Touren kannst du noch prüfen. Ein Mangel wird dann als Reklamation erfasst. | You can still check priority properties of finished routes. A defect is then recorded as a complaint. | Biten turların öncelikli mülklerini hâlâ kontrol edebilirsin. Bir eksik o zaman şikâyet olarak kaydedilir. | لا يزال بإمكانك فحص العقارات ذات الأولوية في الجولات المنتهية. يُسجَّل أي خلل كشكوى.
Kontrollroute ab {} Uhr | Inspection route from {} | Kontrol rotası saat {} itibarıyla | مسار التفتيش من الساعة {}
Eine Stunde nach dem Start der ersten Tour ({} um {} Uhr). Bis dahin sammelt die App die Prioritätsobjekte, die die Touren schon erledigt haben. Du kannst auch schon vorher losfahren. | One hour after the first route started ({} at {}). Until then the app collects the priority properties the routes have already done. You can also leave earlier. | İlk turun başlamasından bir saat sonra ({}, saat {}). O zamana kadar uygulama turların bitirdiği öncelikli mülkleri toplar. Daha önce de yola çıkabilirsin. | بعد ساعة من بدء الجولة الأولى ({} الساعة {}). حتى ذلك الحين يجمع التطبيق العقارات ذات الأولوية التي أنجزتها الجولات. يمكنك الانطلاق قبل ذلك أيضًا.
Bitte jetzt losfahren | Please leave now | Lütfen şimdi yola çık | يرجى الانطلاق الآن
Die Touren sind seit {} draußen. Fahr die Prioritätsobjekte ab, die schon erledigt sind. | The routes have been out for {}. Drive to the priority properties that are already done. | Turlar {} süredir dışarıda. Bitmiş öncelikli mülkleri dolaş. | الجولات في الخارج منذ {}. مرّ على العقارات ذات الأولوية المنجزة.
Kontrollroute läuft | Inspection route in progress | Kontrol rotası sürüyor | مسار التفتيش جارٍ
{} geprüft | {} checked | {} kontrol edildi | تم فحص {}
{} erledigt und noch zu prüfen | {} done and still to check | {} bitti, kontrol bekliyor | {} منجزة وبانتظار الفحص
{} noch nicht angefahren. | {} not visited yet. | {} henüz gidilmedi. | {} لم تتم زيارتها بعد.
Tour aktiv | Route active | Tur aktif | الجولة نشطة
Tour beendet | Route finished | Tur bitti | انتهت الجولة
Nächstes: {} | Next: {} | Sıradaki: {} | التالي: {}
Tour {} | Route {} | Tur {} | الجولة {}
erledigt {} Uhr | done at {} | saat {} bitti | أُنجزت الساعة {}
Navigation starten | Start navigation | Navigasyonu başlat | ابدأ الملاحة
Objekt prüfen | Check property | Mülkü kontrol et | افحص العقار
Gerade ist kein erledigtes Prioritätsobjekt offen. | No finished priority property is open right now. | Şu anda bitmiş açık öncelikli mülk yok. | لا يوجد عقار ذو أولوية منجز ومفتوح حاليًا.
Alle Prioritätsobjekte geprüft. | All priority properties checked. | Tüm öncelikli mülkler kontrol edildi. | تم فحص جميع العقارات ذات الأولوية.
Sobald eine Tour eins erledigt, erscheint es hier. | As soon as a route finishes one, it appears here. | Bir tur birini bitirince burada görünür. | بمجرد أن تنجز جولة أحدها، يظهر هنا.
noch nicht angefahren | not visited yet | henüz gidilmedi | لم تتم زيارته بعد
Die Touren haben keine Prioritätsobjekte. Im Backoffice am Objekt „Prioritätsobjekt“ anhaken. | The routes have no priority properties. Tick "Priority property" on the property in the backoffice. | Turlarda öncelikli mülk yok. Backoffice'te mülkte "Öncelikli mülk" işaretle. | لا توجد عقارات ذات أولوية في الجولات. فعّل "عقار ذو أولوية" عند العقار في المكتب الخلفي.
Prioritätskontrolle | Priority inspection | Öncelik kontrolü | فحص الأولوية
{} Touren draußen | {} routes out | {} tur dışarıda | {} جولات في الخارج
Anderes Objekt einer Tour prüfen | Check another property on a route | Bir turun başka mülkünü kontrol et | افحص عقارًا آخر في جولة
Kontrollroute | Inspection route | Kontrol rotası | مسار التفتيش
tourenübergreifend | across routes | turlar arası | عبر الجولات
{} Prioritätsobjekte | {} priority properties | {} öncelikli mülk | {} عقارات ذات أولوية
Foto vom Mangel | Photo of the defect | Eksiğin fotoğrafı | صورة الخلل
Foto nach der Nacharbeit | Photo after rework | Düzeltme sonrası fotoğraf | صورة بعد إعادة العمل
Mangel | Defect | Eksik | الخلل
Nach der Nacharbeit | After rework | Düzeltmeden sonra | بعد إعادة العمل
Freigeben, erledigt | Approve, done | Onayla, bitti | وافق، منجز
Weitere Nacharbeit | More rework | Ek düzeltme | إعادة عمل إضافية
{} muss als Nächstes zurück. Du bekommst dann ein Foto. | {} must go back next. You will then get a photo. | {} sıradaki olarak geri dönmeli. Sonra bir fotoğraf alacaksın. | يجب أن يعود {} تاليًا. ستحصل بعدها على صورة.
eingefordert {} Uhr | requested at {} | saat {} istendi | طُلبت الساعة {}
Nacharbeiten | Rework jobs | Düzeltmeler | أعمال إعادة العمل
{} zur Freigabe | {} for approval | {} onay bekliyor | {} بانتظار الموافقة
Nacharbeit: | Rework: | Düzeltme: | إعادة العمل:
Fahr jetzt als Nächstes zurück zu diesem Objekt. | Drive back to this property next. | Şimdi sıradaki olarak bu mülke geri dön. | عد الآن إلى هذا العقار كخطوة تالية.
{} fordert Nacharbeit von {} an {}: {} | {} requests rework from {} at {}: {} | {}, {} kişisinden {} için düzeltme istiyor: {} | {} يطلب إعادة العمل من {} عند {}: {}
Nacharbeit an | Rework sent to | Düzeltme gönderildi: | إعادة العمل إلى
kommt als nächstes Objekt | comes as the next property | sıradaki mülk olarak gelir | يأتي كالعقار التالي
Reklamation angelegt | Complaint created | Şikâyet oluşturuldu | تم إنشاء الشكوى
sieht sie beim nächsten Einsatz an diesem Objekt | will see it at this property in the next operation | bir sonraki operasyonda bu mülkte görecek | سيراها في العملية القادمة عند هذا العقار
Nacharbeit erledigt, Foto senden | Rework done, send photo | Düzeltme bitti, fotoğraf gönder | إعادة العمل منجزة، أرسل صورة
Nacharbeit{} | Rework{} | Düzeltme{} | إعادة العمل{}
Kontrollfahrer {} | Inspection driver {} | Kontrol sürücüsü {} | سائق التفتيش {}
Zurück zu {} | Back to {} | {} adresine geri dön | عد إلى {}
Dieses Objekt ist jetzt dein nächstes und lässt sich nicht nach hinten schieben. | This property is now your next one and cannot be moved back. | Bu mülk artık sıradaki ve geriye alınamaz. | هذا العقار هو التالي الآن ولا يمكن تأجيله.
Das muss nachgearbeitet werden | This needs rework | Bunun düzeltilmesi gerekiyor | هذا يحتاج إعادة عمل
Reklamation vom letzten Einsatz | Complaint from the last operation | Son operasyondan şikâyet | شكوى من العملية الأخيرة
Bitte diesmal genau auf diese Fläche achten. | Please pay close attention to this area this time. | Lütfen bu sefer bu alana dikkat et. | يرجى الانتباه جيدًا لهذه المساحة هذه المرة.
Kontrolle der Prioritätsobjekte | Inspection of priority properties | Öncelikli mülklerin kontrolü | فحص العقارات ذات الأولوية
Note offen | Grade open | Not açık | الدرجة مفتوحة
Note | Grade | Not | الدرجة
{} Reklamation{} offen | {1} open complaint(s) | {1} açık şikâyet | {1} شكاوى مفتوحة
{} von {} gerufenen Touren unterwegs | {} of {} called routes on the way | Çağrılan {2} turdan {1} tanesi yolda | {} من {} جولات مستدعاة في الطريق
Gerade läuft kein Einsatz | No operation running right now | Şu anda operasyon yok | لا توجد عملية جارية حاليًا
{} von {} Objekten erledigt | {} of {} properties done | {} / {} mülk bitti | تم إنجاز {} من {} عقارات
{} Touren fertig | {} routes done | {} tur bitti | {} جولات منتهية
Gesamtnote {} | Overall grade {} | Genel not {} | الدرجة الإجمالية {}
Sobald ein Einsatz ausgerufen ist, siehst du hier Fortschritt und Bewertung je Standort. | As soon as an operation is called out, you see progress and rating per depot here. | Bir operasyon başlatılınca burada şube başına ilerlemeyi ve puanı görürsün. | بمجرد إطلاق عملية، سترى هنا التقدم والتقييم لكل فرع.
Gesamtlage aller Standorte | Overall situation of all depots | Tüm şubelerin genel durumu | الوضع العام لجميع الفروع
Diese Ansicht ist nur zur Information. Entschieden und gesteuert wird von Gebietsleitung und Einsatzleitern. | This view is for information only. Area management and operations leads decide and control. | Bu görünüm sadece bilgi içindir. Kararı ve yönetimi bölge yönetimi ve operasyon şefleri verir. | هذا العرض للمعلومات فقط. تتخذ إدارة المنطقة وقادة العمليات القرارات وتتولى التوجيه.
Touren gerufen | Routes called | Çağrılan turlar | الجولات المستدعاة
Reklamationen offen | Open complaints | Açık şikâyetler | الشكاوى المفتوحة
Nacharbeiten offen | Open rework | Açık düzeltmeler | أعمال إعادة مفتوحة
antippen für Details | tap for details | ayrıntılar için dokun | اضغط للتفاصيل
Bewertung des Einsatzes | Operation rating | Operasyonun puanı | تقييم العملية
Dir ist gerade keine Tour zugeordnet. | No route is assigned to you right now. | Şu anda sana atanmış tur yok. | لا توجد جولة مخصصة لك حاليًا.
ohne Rückmeldung der Gebietsleitung | without feedback from area management | bölge yönetiminden geri bildirim olmadan | دون رد من إدارة المنطقة
Hinweis der Leitung: | Note from management: | Yönetimin notu: | ملاحظة من الإدارة:
Deine Tour {} | Your route {} | Turun {} | جولتك {}
Kein Einsatz | No operation | Operasyon yok | لا توجد عملية
{} Objekte. Wenn du gerufen wirst, erscheint der Ruf hier. | {} properties. When you are called, the call appears here. | {} mülk. Çağrıldığında çağrı burada görünür. | {} عقارات. عندما يتم استدعاؤك، يظهر الاستدعاء هنا.
Einsatz möglich | Operation possible | Operasyon olabilir | العملية محتملة
Halte dich bereit | Be ready | Hazır ol | كن مستعدًا
Noch keine Pflicht zu reagieren. | No need to respond yet. | Henüz yanıt verme zorunluluğu yok. | لا يلزم الرد بعد.
Bitte erreichbar und startklar sein. | Please be reachable and ready to go. | Lütfen ulaşılabilir ve hazır ol. | يرجى أن تكون متاحًا وجاهزًا للانطلاق.
Gelesen | Read | Okundu | تمت القراءة
um {}. | at {}. | saat {}. | الساعة {}.
Bin bereit | I'm ready | Hazırım | أنا جاهز
Tour {}, {}. {} | Route {}, {}. {} | Tur {}, {}. {} | الجولة {}، {}. {}
Sofort losfahren | Leave immediately | Hemen yola çık | انطلق فورًا
direkt am ersten Objekt: | directly at the first property: | doğrudan ilk mülkte: | مباشرة عند العقار الأول:
{}. {} Objekte. | {}. {} properties. | {}. {} mülk. | {}. {} عقارات.
Dein Auftrag | Your job | Görevin | مهمتك
← Nicht verfügbar | ← Not available | ← Müsait değilim | ← غير متاح
Zusagen | Accept | Kabul et | قبول
Als nicht verfügbar gemeldet | Reported as not available | Müsait değil olarak bildirildi | تم الإبلاغ بعدم التوفر
Die Leitung sieht das und ruft jemand anderen. | Management sees this and calls someone else. | Yönetim bunu görür ve başka birini çağırır. | ترى الإدارة ذلك وتستدعي شخصًا آخر.
Doch verfügbar | Available after all | Yine de müsaitim | متاح في النهاية
Fahr zum Standort | Drive to the depot | Şubeye git | توجّه إلى الفرع
Fahr zum ersten Objekt | Drive to the first property | İlk mülke git | توجّه إلى العقار الأول
Ich bin angekommen | I have arrived | Vardım | لقد وصلت
Vorbereitung am Standort | Preparation at the depot | Şubede hazırlık | التحضير في الفرع
Bereit am ersten Objekt | Ready at the first property | İlk mülkte hazır | جاهز عند العقار الأول
Dein Fahrzeug ist gesperrt. | Your vehicle is blocked. | Aracın kullanım dışı. | مركبتك موقوفة.
Warte auf ein Ersatzfahrzeug vom Einsatzleiter. | Wait for a replacement vehicle from the operations lead. | Operasyon şefinden yedek araç bekle. | انتظر مركبة بديلة من قائد العمليات.
Schließfach | Locker | Dolap | الخزانة
Code | Code | Kod | الرمز
Beladen | Load | Yükle | التحميل
Vorher beladen: {} | Load beforehand: {} | Önceden yükle: {} | التحميل مسبقًا: {}
Tour starten | Start route | Turu başlat | ابدأ الجولة
Streuplatz ist besetzt | Grit yard is staffed | Tuz deposunda biri var | ساحة المواد بها شخص
Der Einsatzleiter ist informiert. | The operations lead has been informed. | Operasyon şefine bilgi verildi. | تم إبلاغ قائد العمليات.
Nachgeladen, weiter | Reloaded, continue | Yeniden yüklendi, devam | تمت إعادة التحميل، استمر
Nachladen | Reload | Yeniden yükle | إعادة التحميل
Zurück zum Nachladen | Back to reload | Yeniden yüklemeye dönüş | العودة لإعادة التحميل
gemeldet {}. {} | reported {}. {} | bildirildi {}. {} | تم الإبلاغ {}. {}
alle Objekte angefahren | all properties visited | tüm mülklere gidildi | تمت زيارة جميع العقارات
Tour abschließen | Finish route | Turu bitir | أنهِ الجولة
{} von {} bearbeitet | {} of {} done | {} / {} yapıldı | تم إنجاز {} من {}
{} Ausnahme(n). Danach: {}. | {} exception(s). Afterwards: {}. | {} istisna. Sonra: {}. | {} استثناءات. بعد ذلك: {}.
Tour beenden | End route | Turu sonlandır | إنهاء الجولة
Prioritätsobjekt, wird kontrolliert | Priority property, will be inspected | Öncelikli mülk, kontrol edilecek | عقار ذو أولوية، سيتم فحصه
Gelesen, ich achte diesmal darauf | Read, I'll pay attention this time | Okudum, bu sefer dikkat edeceğim | قرأت ذلك، سأنتبه هذه المرة
Erledigt, Nachweis erfassen | Done, record proof | Bitti, kanıt kaydet | منجز، سجّل الإثبات
Nächstes Objekt | Next property | Sıradaki mülk | العقار التالي
{} von {} | {} of {} | {} / {} | {} من {}
Frist {} Uhr | Deadline {} | Son saat {} | الموعد النهائي {}
Hindernis melden | Report obstacle | Engel bildir | أبلغ عن عائق
Streugut leer | Grit empty | Serpme malzemesi bitti | مواد النثر فارغة
zum Nachladen | to reload | yeniden yüklemeye | لإعادة التحميل
{} von {} angefahren | {} of {} visited | {} / {} mülke gidildi | تمت زيارة {} من {}
Tour vorzeitig beenden | End route early | Turu erken bitir | إنهاء الجولة مبكرًا
Hindernisse | Obstacles | Engeller | العوائق
Tour {} beendet | Route {} finished | Tur {} bitti | انتهت الجولة {}
{} von {} bearbeitet{} | {} of {} done{} | {} / {} yapıldı{} | تم إنجاز {} من {}{}
Reklamationen bis eine Stunde nach Einsatzende kommen direkt zu dir. | Complaints up to one hour after the operation ends come straight to you. | Operasyon bitiminden bir saate kadar gelen şikâyetler doğrudan sana gelir. | الشكاوى حتى ساعة بعد انتهاء العملية تصلك مباشرة.
Nacharbeit {} gemeldet | Rework {} reported | Düzeltme {} bildirildi | تم الإبلاغ عن إعادة العمل {}
{} prüft dein Foto und gibt frei oder fordert weitere Nacharbeit. | {} checks your photo and approves it or requests more rework. | {} fotoğrafını kontrol eder, onaylar veya ek düzeltme ister. | {} يفحص صورتك ويوافق أو يطلب إعادة عمل إضافية.
dieser Einsatz | this operation | bu operasyon | هذه العملية
kein Fahrzeug | no vehicle | araç yok | لا توجد مركبة
Schaden melden | Report damage | Hasar bildir | أبلغ عن ضرر
Nachrichten | Messages | Mesajlar | الرسائل
Keine Reklamationen. | No complaints. | Şikâyet yok. | لا توجد شكاوى.
beim Fahrer | with the driver | sürücüde | لدى السائق
Erledigt | Done | Bitti | منجز
Beim Fahrer | With the driver | Sürücüde | لدى السائق
Zugewiesen | Assigned | Atandı | تم التعيين
Foto zur Reklamation | Photo for the complaint | Şikâyet fotoğrafı | صورة الشكوى
(ursprünglicher Fahrer) | (original driver) | (asıl sürücü) | (السائق الأصلي)
(Bereitschaft) | (standby) | (hazır bekleme) | (الاستعداد)
Nacharbeit erledigt | Rework done | Düzeltme bitti | إعادة العمل منجزة
Fahrer bestimmen | Choose driver | Sürücü belirle | حدد السائق
{}Tour {} | {}Route {} | {}Tur {} | {}الجولة {}
Fälle | Cases | Vakalar | الحالات
Fall | Case | Vaka | الحالة
zur Klärung | to resolve | çözülecek | للحل
Alles geklärt | All resolved | Hepsi çözüldü | تم حل كل شيء
Hindernisse, fehlende Schlüssel und Soforthilfe der Fahrer landen hier, nicht bei der Einsatzleitung. | Obstacles, missing keys and drivers' emergency help land here, not with the operations lead. | Engeller, eksik anahtarlar ve sürücülerin acil yardım çağrıları buraya gelir, operasyon şefine değil. | العوائق والمفاتيح الناقصة وطلبات المساعدة الفورية من السائقين تصل هنا، وليس إلى قيادة العمليات.
Kein offener Fall. | No open case. | Açık vaka yok. | لا توجد حالة مفتوحة.
Offen | Open | Açık | مفتوح
Schlüssel liegt vor | Key available | Anahtar mevcut | المفتاح متوفر
Beim Kunden angefordert | Requested from customer | Müşteriden istendi | طُلب من العميل
Foto der Tür oder des Tors | Photo of the door or gate | Kapının fotoğrafı | صورة الباب أو البوابة
gemeldet von {} um {} | reported by {} at {} | {} tarafından saat {} bildirildi | أبلغ عنه {} الساعة {}
Keine offenen Schlüssel-Anforderungen. | No open key requests. | Açık anahtar talebi yok. | لا توجد طلبات مفاتيح مفتوحة.
Schlüsselverwaltung | Key management | Anahtar yönetimi | إدارة المفاتيح
offene Anforderungen beim Kunden | open requests with customers | müşterideki açık talepler | طلبات مفتوحة لدى العملاء
Geklärt | Resolved | Çözüldü | تم الحل
Foto zur Meldung | Photo for the report | Bildirim fotoğrafı | صورة البلاغ
GPS | GPS | GPS | GPS
Antwort: {} | Answer: {} | Yanıt: {} | الرد: {}
Mobiles Werkstattteam | Mobile workshop team | Mobil atölye ekibi | فريق الورشة المتنقل
Werkstatt am Standort | Depot workshop | Şube atölyesi | ورشة الفرع
offene Schadensmeldung | open damage report | açık hasar bildirimi | بلاغ ضرر مفتوح
Keine offenen Schäden | No open damage | Açık hasar yok | لا توجد أضرار مفتوحة
Hierher kommen dringende Schäden, wenn das mobile Team am schnellsten vor Ort ist. | Urgent damage comes here when the mobile team is fastest on site. | Mobil ekip en hızlı ulaşacaksa acil hasarlar buraya gelir. | تصل الأضرار العاجلة هنا عندما يكون الفريق المتنقل الأسرع وصولًا.
Alle Fahrzeuge dieses Standorts fahrbereit. | All vehicles at this depot are roadworthy. | Bu şubenin tüm araçları kullanıma hazır. | جميع مركبات هذا الفرع جاهزة للسير.
Fahrzeuge ab | Vehicles off the road | Kullanım dışı araçlar | مركبات خارج الخدمة
Nachtrag | Addendum | Ek bilgi | إضافة
Freigegeben | Released | Serbest bırakıldı | تم الإفراج
Bei | With | Kimde: | لدى
Nicht fahrbereit | Not roadworthy | Kullanılamaz | غير جاهزة للسير
Neu | New | Yeni | جديد
Angenommen | Accepted | Kabul edildi | تم القبول
In Reparatur | In repair | Tamirde | قيد الإصلاح
Keine Meldungen. | No reports. | Bildirim yok. | لا توجد بلاغات.
Schadensmeldungen | Damage reports | Hasar bildirimleri | بلاغات الأضرار
Tour | Route | Tur | الجولة
Gesperrt | Blocked | Kullanım dışı | موقوفة
Fahrbereit | Roadworthy | Kullanıma hazır | جاهزة للسير
Fuhrpark | Fleet | Araç filosu | الأسطول
{} Fahrzeuge{} | {1} vehicles{2} | {1} araç{2} | {1} مركبات{2}
Keine Antwort nach {} Min. Bitte anrufen. | No answer after {} min. Please call. | {} dakikadır yanıt yok. Lütfen ara. | لا رد بعد {} دقيقة. يرجى الاتصال.
Antwort erwartet innerhalb von {} Min. | Answer expected within {} min. | {} dakika içinde yanıt bekleniyor. | يُتوقع الرد خلال {} دقيقة.
Deine Meldungen | Your reports | Bildirimlerin | بلاغاتك
läuft, bis jemand antwortet | running until someone answers | biri yanıt verene kadar sürer | جارٍ حتى يرد أحد
{} ist gerade in einer Reparatur | {} is busy with a repair right now | {} şu anda bir tamirde | {} مشغول بإصلاح حاليًا
in Reparatur | in repair | tamirde | قيد الإصلاح
Ankunft in etwa | Arrival in about | Tahmini varış | الوصول خلال حوالي
Bleib beim Fahrzeug und sichere die Stelle ab. | Stay with the vehicle and secure the spot. | Aracın yanında kal ve yeri güvenceye al. | ابقَ عند المركبة وأمّن المكان.
Du kannst weiterfahren. Die Antwort kommt hierher. | You can drive on. The answer will come here. | Yola devam edebilirsin. Yanıt buraya gelir. | يمكنك مواصلة القيادة. سيصل الرد هنا.
Schaden {} | Damage {} | Hasar {} | الضرر {}
Gesendet an {} und {} | Sent to {} and {} | {} ve {} kişisine gönderildi | أُرسل إلى {} و{}
Gesendet an die Einsatzzentrale | Sent to the dispatch centre | Operasyon merkezine gönderildi | أُرسل إلى مركز العمليات
Bleib in Sicherheit. Bei Verletzten zuerst 112 wählen. | Stay safe. If anyone is injured, call 112 first. | Güvende kal. Yaralı varsa önce 112'yi ara. | ابقَ في أمان. في حال وجود مصابين اتصل بـ 112 أولًا.
Fahr weiter zum nächsten Objekt. Die Antwort kommt hierher. | Drive on to the next property. The answer will come here. | Sıradaki mülke devam et. Yanıt buraya gelir. | تابع إلى العقار التالي. سيصل الرد هنا.
ungenügend | insufficient | yetersiz | غير كافٍ
Laufender Einsatz | Current operation | Süren operasyon | العملية الجارية
Schaden | Damage | Hasar | ضرر
Unfall | Accident | Kaza | حادث
Unfall gemeldet | Accident reported | Kaza bildirildi | تم الإبلاغ عن حادث
Ruf bis Ankunft am Standort | Call to arrival at depot | Çağrıdan şubeye varışa | من الاستدعاء حتى الوصول إلى الفرع
Min (Median) | min (median) | dk (medyan) | دقيقة (الوسيط)
Ziel ≤ | Target ≤ | Hedef ≤ | الهدف ≤
Touren in der Soll-Zeit | Routes within target time | Hedef sürede biten turlar | الجولات ضمن الوقت المحدد
{} von {} ({} %) | {} of {} ({} %) | {} / {} (%{}) | {} من {} ({}٪)
Soll-Zeit + | Target time + | Hedef süre + | الوقت المحدد +
Objekte vor Frist erledigt | Properties done before deadline | Son saatten önce biten mülkler | عقارات أُنجزت قبل الموعد
Ziel ≥ 98 % | Target ≥ 98 % | Hedef ≥ %98 | الهدف ≥ 98٪
{}, davon {} ohne gefahrene Tour | {}, of which {} without a route driven | {}, bunların {} tanesi tur yapılmadan | {}، منها {} دون جولة منفذة
je 100 Objekte, ohne Tour doppelt | per 100 properties, double without a route | 100 mülk başına, tursuzsa iki kat | لكل 100 عقار، مضاعف دون جولة
Schäden, Unfälle, Störungen | Damage, accidents, breakdowns | Hasarlar, kazalar, arızalar | أضرار، حوادث، أعطال
{} Schäden | {} damage reports | {} hasar | {} أضرار
{} Unfälle | {} accidents | {} kaza | {} حوادث
{} Störungen | {} breakdowns | {} arıza | {} أعطال
je 10 Touren, Unfall doppelt | per 10 routes, accident counts double | 10 tur başına, kaza iki kat | لكل 10 جولات، الحادث مضاعف
Noch keine Bewertung | No rating yet | Henüz puan yok | لا يوجد تقييم بعد
Sobald Touren gerufen und gefahren sind, rechnet die App die Note aus. | As soon as routes are called and driven, the app calculates the grade. | Turlar çağrılıp yapılınca uygulama notu hesaplar. | بمجرد استدعاء الجولات وتنفيذها، يحسب التطبيق الدرجة.
Abzug vor allem bei: | Points lost mainly for: | Puan kaybı özellikle: | الخصم بشكل رئيسي في:
(Note | (grade | (not | (الدرجة
Alle Kennzahlen im Ziel. | All indicators on target. | Tüm göstergeler hedefte. | جميع المؤشرات ضمن الهدف.
noch keine Daten | no data yet | henüz veri yok | لا توجد بيانات بعد
Gewicht {} % | Weight {} % | Ağırlık %{} | الوزن {}٪
{} Nachladung{} ({} Tour{}) | {1} reload(s) ({3} route(s)) | {1} yeniden yükleme ({3} tur) | {1} إعادة تحميل ({3} جولة)
keine Nachladung | no reload | yeniden yükleme yok | لا إعادة تحميل
Punkten glatt | points icy | noktada buz | نقاط زلقة
außerhalb) | outside) | dışında) | خارج)
Ankunft | Arrival | Varış | الوصول
Soll-Zeit | Target time | Hedef süre | الوقت المحدد
Rekl. | Compl. | Şik. | شكاوى
{} statt {} Min | {} instead of {} min | {} dk yerine {} | {} بدلًا من {} دقيقة
Keine. | None. | Yok. | لا شيء.
Tour {} nicht gerufen | Route {} not called | Tur {} çağrılmadı | لم تُستدعَ الجولة {}
Hinweis: Hier war Glätte, obwohl kein Einsatz lief. Einsatzentscheidung prüfen. | Note: It was icy here although no operation was running. Check the operation decision. | Not: Operasyon olmamasına rağmen burada buzlanma vardı. Operasyon kararını kontrol et. | ملاحظة: كان هنا انزلاق رغم عدم وجود عملية. راجع قرار العملية.
Störung | Breakdown | Arıza | عطل
nicht verfügbar | not available | müsait değil | غير متاح
Zielwerte ändern | Change targets | Hedefleri değiştir | تغيير الأهداف
Einordnung | Classification | Sınıflandırma | التصنيف
{} von {} Touren gerufen | {} of {} routes called | {} / {} tur çağrıldı | تم استدعاء {} من {} جولات
{} Ausfälle | {} dropouts | {} aksama | {} حالات غياب
Für die Nacharbeit | For follow-up | Sonraki işler için | للمتابعة
Touren über Soll-Zeit ({}) ▾ | Routes over target time ({}) ▾ | Hedef süreyi aşan turlar ({}) ▾ | جولات تجاوزت الوقت المحدد ({}) ▾
Reklamationen außerhalb gefahrener Touren ({}) ▾ | Complaints outside driven routes ({}) ▾ | Yapılan turlar dışındaki şikâyetler ({}) ▾ | شكاوى خارج الجولات المنفذة ({}) ▾
Schäden, Unfälle, Störungen ({}) ▾ | Damage, accidents, breakdowns ({}) ▾ | Hasarlar, kazalar, arızalar ({}) ▾ | أضرار، حوادث، أعطال ({}) ▾
Ausfälle und Nachbereitung ({}) ▾ | Dropouts and follow-up ({}) ▾ | Aksamalar ve sonraki işler ({}) ▾ | حالات الغياب والمتابعة ({}) ▾
So wird die Note berechnet ▾ | How the grade is calculated ▾ | Not nasıl hesaplanır ▾ | كيف تُحسب الدرجة ▾
Jede Kennzahl bekommt eine Schulnote von 1 bis 6, die Gesamtnote ist der gewichtete Durchschnitt. Ruf bis Ankunft: Note 1 bis 70 % des Ziels, 2 bis zum Ziel, 3 bis 120 %, 4 bis 150 %, 5 bis 200 %. Soll-Zeit: 1 ab 95 %, 2 ab 90 %, 3 ab 80 %, 4 ab 70 %, 5 ab 50 %. Fristen: 1 ab 98 %, 2 ab 95 %, 3 ab 90 %, 4 ab 80 %, 5 ab 65 %. Reklamationen je 100 Objekte (außerhalb gefahrener Touren doppelt): 1 bis 0,5, 2 bis 1, 3 bis 2, 4 bis 3, 5 bis 5. Schäden je 10 Touren (Unfall doppelt, Störung halb): 1 bis 0,5, 2 bis 1, 3 bis 2, 4 bis 3, 5 bis 4. Kennzahlen ohne Daten zählen nicht mit. | Each indicator gets a grade from 1 (best) to 6, the overall grade is the weighted average. Call to arrival: grade 1 up to 70 % of the target, 2 up to the target, 3 up to 120 %, 4 up to 150 %, 5 up to 200 %. Target time: 1 from 95 %, 2 from 90 %, 3 from 80 %, 4 from 70 %, 5 from 50 %. Deadlines: 1 from 98 %, 2 from 95 %, 3 from 90 %, 4 from 80 %, 5 from 65 %. Complaints per 100 properties (double outside driven routes): 1 up to 0.5, 2 up to 1, 3 up to 2, 4 up to 3, 5 up to 5. Damage per 10 routes (accident double, breakdown half): 1 up to 0.5, 2 up to 1, 3 up to 2, 4 up to 3, 5 up to 4. Indicators without data do not count. | Her gösterge 1 (en iyi) ile 6 arasında not alır, genel not ağırlıklı ortalamadır. Çağrıdan varışa: hedefin %70'ine kadar not 1, hedefe kadar 2, %120'ye kadar 3, %150'ye kadar 4, %200'e kadar 5. Hedef süre: %95'ten itibaren 1, %90'dan 2, %80'den 3, %70'ten 4, %50'den 5. Son saatler: %98'den 1, %95'ten 2, %90'dan 3, %80'den 4, %65'ten 5. 100 mülk başına şikâyet (yapılan turlar dışında iki kat): 0,5'e kadar 1, 1'e kadar 2, 2'ye kadar 3, 3'e kadar 4, 5'e kadar 5. 10 tur başına hasar (kaza iki kat, arıza yarım): 0,5'e kadar 1, 1'e kadar 2, 2'ye kadar 3, 3'e kadar 4, 4'e kadar 5. Verisi olmayan göstergeler sayılmaz. | يحصل كل مؤشر على درجة من 1 (الأفضل) إلى 6، والدرجة الإجمالية هي المتوسط المرجح. من الاستدعاء حتى الوصول: الدرجة 1 حتى 70٪ من الهدف، 2 حتى الهدف، 3 حتى 120٪، 4 حتى 150٪، 5 حتى 200٪. الوقت المحدد: 1 من 95٪، 2 من 90٪، 3 من 80٪، 4 من 70٪، 5 من 50٪. المواعيد النهائية: 1 من 98٪، 2 من 95٪، 3 من 90٪، 4 من 80٪، 5 من 65٪. الشكاوى لكل 100 عقار (مضاعفة خارج الجولات المنفذة): 1 حتى 0.5، 2 حتى 1، 3 حتى 2، 4 حتى 3، 5 حتى 5. الأضرار لكل 10 جولات (الحادث مضاعف، العطل نصف): 1 حتى 0.5، 2 حتى 1، 3 حتى 2، 4 حتى 3، 5 حتى 4. المؤشرات بدون بيانات لا تُحتسب.
unterwegs, alle Standorte | on the road, all depots | yolda, tüm şubeler | متنقل، جميع الفروع
Ansicht als Admin | Viewing as admin | Yönetici görünümü | عرض كمسؤول
Menü | Menu | Menü | القائمة
Deine Rolle „{}“ arbeitet im Backoffice. | Your role "{}" works in the backoffice. | "{}" rolün Backoffice'te çalışır. | دورك "{}" يعمل في المكتب الخلفي.
Backoffice öffnen | Open backoffice | Backoffice'i aç | افتح المكتب الخلفي
Route und Navi | Route and navigation | Rota ve navigasyon | المسار والملاحة
Keine Antwort der Gebietsleitung seit {} Min | No answer from area management for {} min | Bölge yönetiminden {} dakikadır yanıt yok | لا رد من إدارة المنطقة منذ {} دقيقة
eigenmächtig ausrufen möglich | calling out on your own authority possible | kendi yetkinle başlatma mümkün | الإطلاق بقرار ذاتي ممكن
Keine Antwort von {} auf {} | No answer from {} to {} | {} kişisinden {} için yanıt yok | لا رد من {} على {}
{}: Fahrzeug gesperrt | {}: vehicle blocked | {}: araç kullanım dışı | {}: المركبة موقوفة
Ersatz zuweisen | Assign replacement | Yedek ata | عيّن بديلًا
{} nicht verfügbar für {} | {} not available for {} | {}, {} için müsait değil | {} غير متاح لـ {}
Soforthilfe von {} | Emergency help from {} | {} kişisinden acil yardım | مساعدة فورية من {}
Tour {}{} | Route {}{} | Tur {}{} | الجولة {}{}
{} antwortet nicht seit {} Min | {} not answering for {} min | {} {} dakikadır yanıt vermiyor | {} لا يرد منذ {} دقيقة
{}, Tour {} | {}, route {} | {}, tur {} | {}، الجولة {}
Schaden gemeldet: {} | Damage reported: {} | Hasar bildirildi: {} | تم الإبلاغ عن ضرر: {}
{} informiert | {} informed | {} bilgilendirildi | تم إبلاغ {}
Zentrale antwortet nicht seit {} Min | Dispatch not answering for {} min | Merkez {} dakikadır yanıt vermiyor | المركز لا يرد منذ {} دقيقة
{}: nicht getankt oder beladen | {}: not refuelled or loaded | {}: yakıt alınmadı veya yüklenmedi | {}: لم يتم التزود بالوقود أو التحميل
Neuer Befund von {}: {} Touren empfohlen | New findings from {}: {} routes recommended | {} kişisinden yeni tespit: {} tur önerildi | نتائج جديدة من {}: {} جولات موصى بها
Entscheidung nötig: {} fragt Einsatz an ({}) | Decision needed: {} requests operation ({}) | Karar gerekli: {} operasyon istiyor ({}) | مطلوب قرار: {} يطلب عملية ({})
Reklamation ohne passenden Fahrer | Complaint without a suitable driver | Uygun sürücüsü olmayan şikâyet | شكوى بدون سائق مناسب
{}: eigenmächtig ausgerufen von {} | {}: called out on own authority by {} | {}: {} tarafından kendi yetkisiyle başlatıldı | {}: أطلقها {} بقرار ذاتي
Befund {}: {} Touren empfohlen | Findings {}: {} routes recommended | Tespit {}: {} tur önerildi | النتائج {}: {} جولات موصى بها
Soforthilfe {} | Emergency help {} | Acil yardım {} | مساعدة فورية {}
{}: Streugut leer, {} kommt zum Nachladen | {}: grit empty, {} is coming to reload | {}: malzeme bitti, {} yeniden yüklemeye geliyor | {}: مواد النثر فارغة، {} قادم لإعادة التحميل
Streuplatz besetzen | Staff the grit yard | Tuz deposuna birini gönder | أرسل شخصًا إلى ساحة المواد
{}: {} kommt zum Nachladen zurück | {}: {} is coming back to reload | {}: {} yeniden yüklemek için dönüyor | {}: {} عائد لإعادة التحميل
Gespräch nötig: {} | Talk needed: {} | Görüşme gerekli: {} | مطلوب حديث: {}
erneute Reklamation {} | repeat complaint {} | tekrar şikâyet {} | شكوى متكررة {}
Nacharbeit läuft: {} zurück zu {} | Rework in progress: {} back to {} | Düzeltme sürüyor: {}, {} adresine dönüyor | إعادة العمل جارية: {} عائد إلى {}
Nacharbeit erledigt: {} ({}) | Rework done: {} ({}) | Düzeltme bitti: {} ({}) | إعادة العمل منجزة: {} ({})
prüfen und freigeben | check and approve | kontrol et ve onayla | افحص ووافق
Touren seit {} draußen | Routes out for {} | Turlar {} süredir dışarıda | الجولات في الخارج منذ {}
Kontrollroute jetzt abfahren | Drive the inspection route now | Kontrol rotasını şimdi dolaş | قُد مسار التفتيش الآن
Neue Schadensmeldung | New damage report | Yeni hasar bildirimi | بلاغ ضرر جديد
Weniger anzeigen | Show less | Daha az göster | عرض أقل
Jetzt reagieren: | Act now: | Şimdi harekete geç: | تصرّف الآن:
Schließen | Close | Kapat | إغلاق
Du hast das Objekt auf Tour {} bearbeitet. Kannst du zurückfahren? | You serviced this property on route {}. Can you go back? | Bu mülkte tur {} sırasında çalıştın. Geri dönebilir misin? | لقد عملت على هذا العقار في الجولة {}. هل يمكنك العودة؟
Ja, ich fahre zurück | Yes, I'll go back | Evet, geri dönüyorum | نعم، سأعود
Nein, geht gerade nicht | No, not possible right now | Hayır, şu an olmaz | لا، غير ممكن الآن
Verstanden | Understood | Anlaşıldı | فهمت
Unterwegs, ca. | On the way, approx. | Yoldayım, yaklaşık | في الطريق، حوالي
Minuten | minutes | dakika | دقيقة
An | To | Alıcı: | إلى
Gerade in Reparatur, melde mich in 15 Min | Busy with a repair, will get back in 15 min | Şu an tamirdeyim, 15 dakikaya dönerim | مشغول بإصلاح، سأرد خلال 15 دقيقة
An mobiles Team weitergeben | Pass on to mobile team | Mobil ekibe aktar | حوّل إلى الفريق المتنقل
Foto vom Schaden | Photo of the damage | Hasar fotoğrafı | صورة الضرر
Noch fahrbereit | Still roadworthy | Hâlâ kullanılabilir | لا تزال جاهزة للسير
Fahrzeug ist gesperrt | Vehicle is blocked | Araç kullanım dışı | المركبة موقوفة
{}, Tour {}, Heimatstandort {}{} | {}, route {}, home depot {}{} | {}, tur {}, ana şube {}{} | {}، الجولة {}، الفرع الأساسي {}{}
Zu dir, weil: {}{} | To you because: {}{} | Sana geldi, çünkü: {}{} | إليك لأن: {}{}
Vorschau | Preview | Önizleme | معاينة
Foto wird hochgeladen … | Uploading photo … | Fotoğraf yükleniyor … | جارٍ رفع الصورة …
Foto gespeichert ✓ | Photo saved ✓ | Fotoğraf kaydedildi ✓ | تم حفظ الصورة ✓
Foto konnte nicht hochgeladen werden. Netz prüfen und Foto erneut aufnehmen. | Photo could not be uploaded. Check the network and take the photo again. | Fotoğraf yüklenemedi. Ağı kontrol et ve fotoğrafı tekrar çek. | تعذّر رفع الصورة. تحقق من الشبكة والتقط الصورة مجددًا.
Das Foto wird noch hochgeladen, einen Moment. | The photo is still uploading, one moment. | Fotoğraf hâlâ yükleniyor, bir dakika. | الصورة لا تزال قيد الرفع، لحظة.
Foto konnte nicht hochgeladen werden. Netz prüfen und erneut versuchen. | Photo could not be uploaded. Check the network and try again. | Fotoğraf yüklenemedi. Ağı kontrol et ve tekrar dene. | تعذّر رفع الصورة. تحقق من الشبكة وحاول مجددًا.
Einsatzleiter am Standort | Operations lead at the depot | Şubedeki operasyon şefi | قائد العمليات في الفرع
Geschäftsführung (nur Information) | Management (information only) | Genel müdürlük (sadece bilgi) | الإدارة العليا (للمعلومات فقط)
Gesamtlage ansehen | View overall situation | Genel durumu gör | عرض الوضع العام
angemeldet mit {} | signed in with {} | {} ile giriş yapıldı | مسجّل الدخول بـ {}
Ansicht als (nur für Administratoren, zum Testen) | View as (administrators only, for testing) | Şu rol olarak görüntüle (sadece yöneticiler, test için) | العرض كـ (للمسؤولين فقط، للاختبار)
Schieben | Slide | Kaydır | سحب
Tippen | Tap | Dokun | نقر
Bestätigen durch | Confirm by | Onaylama yöntemi | التأكيد عن طريق
Abmelden | Sign out | Çıkış yap | تسجيل الخروج
Beta-Version | Beta version | Beta sürüm | نسخة تجريبية
Fragen und Fehler bitte direkt an die Verwaltung. | Please send questions and bugs directly to the office. | Soru ve hataları lütfen doğrudan idareye bildir. | يرجى إرسال الأسئلة والأخطاء مباشرة إلى الإدارة.
Der vollständige Verlauf steht im Backoffice unter Protokoll. | The full history is in the backoffice under Log. | Tüm geçmiş Backoffice'te Kayıt altında. | السجل الكامل موجود في المكتب الخلفي تحت السجل.
Alle Rufe, Kontrollfahrten, Anfragen, Reklamationen und Meldungen dieses Einsatzes werden gesichert und für den nächsten Einsatz zurückgesetzt. | All calls, inspection drives, requests, complaints and reports of this operation are saved and reset for the next operation. | Bu operasyonun tüm çağrıları, kontrol turları, talepleri, şikâyetleri ve bildirimleri saklanır ve bir sonraki operasyon için sıfırlanır. | تُحفظ جميع الاستدعاءات وجولات التفتيش والطلبات والشكاوى والبلاغات لهذه العملية وتُعاد للعملية القادمة.
Nachweise mit Fotos, Schäden, Fahrzeugstatus und das Protokoll bleiben erhalten. | Proofs with photos, damage, vehicle status and the log are kept. | Fotoğraflı kanıtlar, hasarlar, araç durumu ve kayıt korunur. | تبقى الإثباتات مع الصور والأضرار وحالة المركبات والسجل محفوظة.
Bezeichnung | Name | Ad | الاسم
Einsatz abgeschlossen und gesichert | Operation closed and saved | Operasyon kapatıldı ve kaydedildi | تم إنهاء العملية وحفظها
Einzeln | Single | Tek tek | فردي
Je Standort | Per depot | Şube başına | لكل فرع
Alle Standorte | All depots | Tüm şubeler | جميع الفروع
Umfang | Scope | Kapsam | النطاق
Start der Kontrollfahrt | Start of inspection drive | Kontrol turunun başlangıcı | بدء جولة التفتيش
Jeder Standort hat seinen Kontrollfahrer mit festen Kontrollpunkten. Den Befund sehen Einsatzleiter und Gebietsleitung. | Each depot has its inspection driver with fixed checkpoints. The operations lead and area management see the findings. | Her şubenin sabit kontrol noktaları olan bir kontrol sürücüsü var. Tespiti operasyon şefi ve bölge yönetimi görür. | لكل فرع سائق تفتيش بنقاط تفتيش ثابتة. يرى قائد العمليات وإدارة المنطقة النتائج.
Anfrage senden | Send request | Talebi gönder | أرسل الطلب
{} fragt Kontrollfahrt an: {}, Start {} | {} requests inspection drive: {}, start {} | {} kontrol turu istiyor: {}, başlangıç {} | {} يطلب جولة تفتيش: {}، البدء {}
Angefragt bei | Requested from | Talep edilen: | طُلب من
{} bestätigt Kontrollfahrt | {} confirms inspection drive | {} kontrol turunu onaylıyor | {} يؤكد جولة التفتيش
Noch das Foto für diesen Punkt | Still need the photo for this point | Bu nokta için fotoğraf eksik | لا تزال صورة هذه النقطة مطلوبة
Bitte zu jedem Kontrollpunkt Foto und Belag erfassen | Please record photo and surface for each checkpoint | Lütfen her kontrol noktası için fotoğraf ve zemin durumu gir | يرجى تسجيل صورة وحالة السطح لكل نقطة تفتيش
z. B. Brücken glatt, Gehwege noch trocken | e.g. bridges icy, pavements still dry | örn. köprüler buzlu, kaldırımlar hâlâ kuru | مثلًا الجسور زلقة، الأرصفة لا تزال جافة
Gesamtbefund | Overall findings | Genel tespit | النتائج الإجمالية
Diese Touren sollten raus | These routes should go out | Bu turlar çıkmalı | يجب أن تخرج هذه الجولات
Notiz | Note | Not | ملاحظة
Eine Empfehlung ruft noch keinen Fahrer. Das entscheiden Einsatzleiter und Gebietsleitung. | A recommendation does not call any driver yet. The operations lead and area management decide. | Öneri henüz sürücü çağırmaz. Buna operasyon şefi ve bölge yönetimi karar verir. | التوصية لا تستدعي أي سائق بعد. يقرر ذلك قائد العمليات وإدارة المنطقة.
Befund {}: {}, {} Touren empfohlen ({}) | Findings {}: {}, {} routes recommended ({}) | Tespit {}: {}, {} tur önerildi ({}) | النتائج {}: {}، {} جولات موصى بها ({})
Befund an Einsatzleiter und Gebietsleitung | Findings sent to operations lead and area management | Tespit operasyon şefine ve bölge yönetimine gönderildi | أُرسلت النتائج إلى قائد العمليات وإدارة المنطقة
keine Tour | no route | tur yok | لا جولة
Befund: {} | Findings: {} | Tespit: {} | النتائج: {}
Empfohlen: {} | Recommended: {} | Önerilen: {} | موصى به: {}
Start {} Uhr | Start {} | Başlangıç saat {} | البدء الساعة {}
Angefragt von {} um {} | Requested by {} at {} | {} tarafından saat {} istendi | طلبها {} الساعة {}
{} von {} Punkten mit Foto | {} of {} points with photo | {} / {} nokta fotoğraflı | {} من {} نقاط مع صورة
Einsatz empfehlen | Recommend operation | Operasyon öner | أوصِ بالعملية
Kontrollnachweis | Inspection proof | Kontrol kanıtı | إثبات التفتيش
Als versendet markiert um {} | Marked as sent at {} | Saat {} gönderildi olarak işaretlendi | عُلّم كمرسل الساعة {}
Als an Kunde versendet markieren | Mark as sent to customer | Müşteriye gönderildi olarak işaretle | علّم كمرسل إلى العميل
Kein Kunde mit gebuchter Kontrolle an dieser Route. | No customer with booked inspection on this route. | Bu rotada kontrol hizmeti alan müşteri yok. | لا يوجد عميل بتفتيش محجوز على هذا المسار.
Foto, Uhrzeit und GPS je Punkt | Photo, time and GPS per point | Nokta başına fotoğraf, saat ve GPS | صورة ووقت وGPS لكل نقطة
Für Kunden mit gebuchter Kontrolle | For customers with booked inspection | Kontrol hizmeti alan müşteriler için | للعملاء ذوي التفتيش المحجوز
Alle {} Punkte (intern) ▾ | All {} points (internal) ▾ | Tüm {} nokta (dahili) ▾ | جميع النقاط الـ {} (داخلي) ▾
Als Text kopieren | Copy as text | Metin olarak kopyala | انسخ كنص
Kontrollnachweis {} an {} als versendet markiert | Inspection proof {} marked as sent to {} | Kontrol kanıtı {}, {} için gönderildi olarak işaretlendi | عُلّم إثبات التفتيش {} كمرسل إلى {}
Vermerkt. Der automatische Versand an Kunden folgt später. | Noted. Automatic sending to customers will come later. | Not edildi. Müşterilere otomatik gönderim daha sonra gelecek. | تم التسجيل. الإرسال التلقائي للعملاء سيأتي لاحقًا.
Kontrollnachweis {}, {}, {} | Inspection proof {}, {}, {} | Kontrol kanıtı {}, {}, {} | إثبات التفتيش {}، {}، {}
Uhr, GPS | time, GPS | saat, GPS | الوقت، GPS
Nachweis als Text kopiert | Proof copied as text | Kanıt metin olarak kopyalandı | تم نسخ الإثبات كنص
Kopieren nicht möglich | Copying not possible | Kopyalanamadı | النسخ غير ممكن
{}: Einschätzung {} „{}“ | {}: assessment {} "{}" | {}: değerlendirme {} "{}" | {}: التقييم {} "{}"
Einschätzung „ | Assessment " | Değerlendirme " | التقييم "
“ gesendet | " sent | " gönderildi | " أُرسل
Rückgängig | Undo | Geri al | تراجع
Einschätzung zurückgenommen | Assessment withdrawn | Değerlendirme geri alındı | تم سحب التقييم
Objekt wieder offen | Property open again | Mülk yeniden açık | العقار مفتوح مجددًا
Entscheidung | Decision | Karar | القرار
Alle {} Kontrollfotos | All {} inspection photos | Tüm {} kontrol fotoğrafı | جميع صور التفتيش الـ {}
{} Objekte | {} properties | {} mülk | {} عقارات
Lage weiter beobachten | Keep monitoring the situation | Durumu izlemeye devam et | استمر في مراقبة الوضع
Erst Kontrollfahrt abwarten | Wait for inspection drive first | Önce kontrol turunu bekle | انتظر جولة التفتيش أولًا
Nur Bereitschaft schicken | Send standby only | Sadece hazır bekleme gönder | أرسل الاستعداد فقط
Anfrage von {} | Request from {} | {} kişisinden talep | طلب من {}
Du entscheidest. Ausgerufen wird danach vom Einsatzleiter. | You decide. The operations lead then calls it out. | Sen karar verirsin. Ardından operasyon şefi başlatır. | أنت تقرر. ثم يطلقها قائد العمليات.
Rückinfo | Feedback | Geri bildirim | ملاحظات
Einschätzung Einsatzleiter: {} | Operations lead's assessment: {} | Operasyon şefinin değerlendirmesi: {} | تقييم قائد العمليات: {}
Wetter und Vorhersage | Weather and forecast | Hava durumu ve tahmin | الطقس والتوقعات
Diese Touren | These routes | Bu turlar | هذه الجولات
Bei Nein: Grund | If no: reason | Hayır ise: neden | في حال الرفض: السبب
Ja, Einsatz | Yes, operation | Evet, operasyon | نعم، عملية
Nein | No | Hayır | لا
Mindestens eine Tour wählen oder „Nein“. | Choose at least one route or "No". | En az bir tur seç veya "Hayır". | اختر جولة واحدة على الأقل أو "لا".
{} stimmt Einsatz {} zu: {} | {} approves operation {}: {} | {}, {} operasyonunu onaylıyor: {} | {} يوافق على العملية {}: {}
Zustimmung an | Approval sent to | Onay gönderildi: | الموافقة إلى
Bitte einen Grund wählen. | Please choose a reason. | Lütfen bir neden seç. | يرجى اختيار سبب.
{} sagt nein zum Einsatz {}: {} | {} says no to operation {}: {} | {}, {} operasyonuna hayır diyor: {} | {} يرفض العملية {}: {}
Antwort an | Answer sent to | Yanıt gönderildi: | الرد إلى
{} ruft aus: {} (abgestimmt mit {}) | {} calls out: {} (agreed with {}) | {} başlatıyor: {} ({} ile kararlaştırıldı) | {} يطلق: {} (بالاتفاق مع {})
Ausgerufen: | Called out: | Başlatıldı: | تم الإطلاق:
{} ruft eigenmächtig aus: {} (keine Antwort der Gebietsleitung nach {} Min) | {} calls out on own authority: {} (no answer from area management after {} min) | {} kendi yetkisiyle başlatıyor: {} ({} dakika sonra bölge yönetiminden yanıt yok) | {} يطلق بقرار ذاتي: {} (لا رد من إدارة المنطقة بعد {} دقيقة)
Eigenmächtig ausgerufen, dokumentiert | Called out on own authority, documented | Kendi yetkisiyle başlatıldı, kayda geçti | أُطلقت بقرار ذاتي، موثّق
Touren empfohlen | Routes recommended | Önerilen turlar | جولات موصى بها
Anfrage offen | Request open | Talep açık | الطلب مفتوح
zugestimmt, noch nicht ausgerufen | approved, not yet called out | onaylandı, henüz başlatılmadı | تمت الموافقة، لم تُطلق بعد
eigenmächtig ausgerufen | called out on own authority | kendi yetkisiyle başlatıldı | أُطلقت بقرار ذاتي
Letzte Abstimmung: {} | Last agreement: {} | Son karar: {} | آخر اتفاق: {}
Fahrer seit | Driver since | Sürücü şu zamandan beri: | السائق منذ
noch nicht eingeteilt | not assigned yet | henüz atanmadı | لم يُعيَّن بعد
Anfrage entscheiden | Decide request | Talebe karar ver | قرّر بشأن الطلب
Kontrollfotos | Inspection photos | Kontrol fotoğrafları | صور التفتيش
Reklamationsbereitschaft: {} | Complaint standby: {} | Şikâyet nöbeti: {} | استعداد الشكاوى: {}
Alle Touren in | All routes in | Şuradaki tüm turlar: | جميع الجولات في
vom Kontrollfahrer empfohlen | recommended by the inspection driver | kontrol sürücüsünün önerdiği | موصى بها من سائق التفتيش
z. B. Rampen und Treppen zuerst | e.g. ramps and stairs first | örn. önce rampalar ve merdivenler | مثلًا المنحدرات والدرج أولًا
Deine Empfehlung geht an {}. Der Einsatzleiter ruft aus, du rufst nicht selbst. | Your recommendation goes to {}. The operations lead calls out, you don't call yourself. | Önerin {} kişisine gider. Operasyon şefi başlatır, sen çağırmazsın. | تذهب توصيتك إلى {}. قائد العمليات يطلقها، وأنت لا تستدعي بنفسك.
Alle wählen | Select all | Hepsini seç | اختر الكل
Keine | None | Hiçbiri | لا شيء
Tätigkeit für die Fahrer | Task for the drivers | Sürücüler için görev | مهمة السائقين
Hinweis an die Fahrer (optional) | Note to the drivers (optional) | Sürücülere not (isteğe bağlı) | ملاحظة للسائقين (اختياري)
Empfehlung senden | Send recommendation | Öneriyi gönder | أرسل التوصية
Bitte mindestens eine Tour wählen. | Please choose at least one route. | Lütfen en az bir tur seç. | يرجى اختيار جولة واحدة على الأقل.
{} empfiehlt Einsatz {}: {} | {} recommends operation {}: {} | {}, {} operasyonunu öneriyor: {} | {} يوصي بالعملية {}: {}
Empfehlung an | Recommendation sent to | Öneri gönderildi: | التوصية إلى
Unwetter | Severe weather | Şiddetli hava | طقس عاصف
Warnung | Warning | Uyarı | تحذير
Niederschlagsradar (DWD) | Precipitation radar (DWD) | Yağış radarı (DWD) | رادار الهطول (DWD)
Warnungen (DWD) | Warnings (DWD) | Uyarılar (DWD) | التحذيرات (DWD)
Daten: Deutscher Wetterdienst über Bright Sky, aktualisiert alle 15 Minuten. Das Glätterisiko ist eine einfache Schätzung aus Temperatur und Niederschlag. | Data: German Weather Service via Bright Sky, updated every 15 minutes. The ice risk is a simple estimate from temperature and precipitation. | Veri: Bright Sky üzerinden Alman Meteoroloji Servisi, 15 dakikada bir güncellenir. Buzlanma riski sıcaklık ve yağıştan basit bir tahmindir. | البيانات: هيئة الأرصاد الألمانية عبر Bright Sky، تُحدَّث كل 15 دقيقة. خطر الانزلاق تقدير بسيط من الحرارة والهطول.
Ausgerufen wird vom Einsatzleiter am Standort | The operations lead at the depot calls it out | Başlatmayı şubedeki operasyon şefi yapar | يطلقها قائد العمليات في الفرع
Gebietsleitung hat zugestimmt | Area management has approved | Bölge yönetimi onayladı | وافقت إدارة المنطقة
Anfrage liegt bei | Request is with | Talep şurada: | الطلب لدى
Um Uhrzeit | At a time | Belirli saatte | في وقت محدد
Alle Arten | All types | Tüm türler | جميع الأنواع
Empfohlen vom Kontrollfahrer | Recommended by the inspection driver | Kontrol sürücüsü önerdi | موصى به من سائق التفتيش
Startzeit | Start time | Başlangıç saati | وقت البدء
z. B. Rampen und Treppen zuerst, Splitt nur an Haltestellen | e.g. ramps and stairs first, grit only at stops | örn. önce rampalar ve merdivenler, mıcır sadece duraklarda | مثلًا المنحدرات والدرج أولًا، الحصى فقط عند المحطات
Stufe | Level | Seviye | المستوى
Wann? | When? | Ne zaman? | متى؟
Bereithalten im Zeitraum | Standby during | Bu aralıkta hazır bekle | الاستعداد خلال الفترة
alle {} zur Auswahl | all {} to choose from | seçilebilecek tüm {} | جميع {} للاختيار
Nur empfohlene | Recommended only | Sadece önerilenler | الموصى بها فقط
Alle | All | Hepsi | الكل
Der Fahrer sieht alle Punkte als Checkliste und hakt sie ab, bevor er zusagt. | The driver sees all points as a checklist and ticks them off before accepting. | Sürücü tüm maddeleri kontrol listesi olarak görür ve kabul etmeden önce işaretler. | يرى السائق جميع النقاط كقائمة تحقق ويؤشر عليها قبل القبول.
Senden | Send | Gönder | إرسال
Vor dem Einsatz nicht beladen. | Do not load before the operation. | Operasyondan önce yükleme. | لا تحمّل قبل العملية.
Vor dem Einsatz beladen. | Load before the operation. | Operasyondan önce yükle. | حمّل قبل العملية.
geht direkt an die Fahrer | goes straight to the drivers | doğrudan sürücülere gider | يذهب مباشرة إلى السائقين
wird sofort ausgerufen, Gebietsleitung hat zugestimmt | is called out immediately, area management has approved | hemen başlatılır, bölge yönetimi onayladı | يُطلق فورًا، وافقت إدارة المنطقة
geht als Anfrage an | goes as a request to | talep olarak gider: | يذهب كطلب إلى
danach {} → {} | afterwards {} → {} | sonra {} → {} | بعد ذلك {} ← {}
Noch keine Tour gewählt | No route chosen yet | Henüz tur seçilmedi | لم تُختر جولة بعد
Diese Touren sind schon gerufen oder angefragt. | These routes are already called or requested. | Bu turlar zaten çağrıldı veya istendi. | هذه الجولات مستدعاة أو مطلوبة بالفعل.
{} ruft aus: {} | {} calls out: {} | {} başlatıyor: {} | {} يطلق: {}
{} (abgestimmt mit {}) | {} (agreed with {}) | {} ({} ile kararlaştırıldı) | {} (بالاتفاق مع {})
{} fragt Einsatz {} bei der Gebietsleitung an: {} | {} requests operation {} from area management: {} | {}, bölge yönetiminden {} operasyonu istiyor: {} | {} يطلب العملية {} من إدارة المنطقة: {}
Anfrage an | Request sent to | Talep gönderildi: | الطلب إلى
{}: {} für {} | {}: {} for {} | {}: {} için {} | {}: {} لـ {}
bereithalten {} bis {} | standby {} to {} | {} ile {} arası hazır bekle | الاستعداد من {} إلى {}
Auftrag bestätigen | Confirm job | Görevi onayla | أكّد المهمة
Festgelegt von {}{}. Hake jeden Punkt ab, dann bestätigst du den Einsatz. | Set by {}{}. Tick off each point, then you confirm the operation. | {}{} tarafından belirlendi. Her maddeyi işaretle, sonra operasyonu onayla. | حدده {}{}. أشّر على كل نقطة، ثم أكّد العملية.
Einsatz bestätigen | Confirm operation | Operasyonu onayla | أكّد العملية
Bitte jeden Punkt abhaken. | Please tick off each point. | Lütfen her maddeyi işaretle. | يرجى التأشير على كل نقطة.
{} bestätigt den Auftrag und sagt zu für {} | {} confirms the job and accepts {} | {} görevi onaylıyor ve {} için kabul ediyor | {} يؤكد المهمة ويقبل {}
{} ist doch verfügbar für {} | {} is available after all for {} | {}, {} için yine de müsait | {} متاح في النهاية لـ {}
{} ist nicht verfügbar für {} | {} is not available for {} | {}, {} için müsait değil | {} غير متاح لـ {}
Leitung ist informiert | Management has been informed | Yönetime bilgi verildi | تم إبلاغ الإدارة
{} ist angekommen ({}) | {} has arrived ({}) | {} vardı ({}) | وصل {} ({})
{} startet {} | {} starts {} | {}, {} turunu başlatıyor | {} يبدأ {}
Keine Antwort seit {} | No answer for {} | {} süredir yanıt yok | لا رد منذ {}
Jetzt anrufen: {} | Call now: {} | Şimdi ara: {} | اتصل الآن: {}
Anderen Fahrer rufen | Call another driver | Başka sürücü çağır | استدعِ سائقًا آخر
Diesen Fahrer verbindlich rufen | Call this driver bindingly | Bu sürücüyü kesin çağır | استدعِ هذا السائق بشكل ملزم
Ersatzfahrzeug | Replacement vehicle | Yedek araç | مركبة بديلة
Ersatzfahrzeug zuweisen | Assign replacement vehicle | Yedek araç ata | عيّن مركبة بديلة
Diese Tour rufen | Call this route | Bu turu çağır | استدعِ هذه الجولة
Bereits verbindlich gerufen von | Already called bindingly by | Zaten kesin çağıran: | استُدعيت بشكل ملزم من قبل
Ausgerufen wird vom Einsatzleiter {}. | Operations lead {} calls it out. | Başlatmayı operasyon şefi {} yapar. | يطلقها قائد العمليات {}.
eigenmächtig | on own authority | kendi yetkisiyle | بقرار ذاتي
Bereit | Ready | Hazır | جاهز
{} von {} um {}{} | {} from {} at {}{} | {}, {} tarafından saat {}{} | {} من {} الساعة {}{}
danach {} | afterwards {} | sonra {} | بعد ذلك {}
in Klärung | being resolved | çözülüyor | قيد الحل
geklärt: | resolved: | çözüldü: | تم الحل:
Meldungen an die Einsatzzentrale | Reports to dispatch | Operasyon merkezine bildirimler | بلاغات إلى مركز العمليات
noch keine Antwort | no answer yet | henüz yanıt yok | لا رد بعد
Schaden: {} | Damage: {} | Hasar: {} | الضرر: {}
Ausnahme | Exception | İstisna | استثناء
Frist {} | Deadline {} | Son saat {} | الموعد النهائي {}
Keine Objekte in dieser Tour. | No properties on this route. | Bu turda mülk yok. | لا توجد عقارات في هذه الجولة.
{} ruft {} für {} (statt {}) | {} calls {} for {} (instead of {}) | {}, {} için {} kişisini çağırıyor ({} yerine) | {} يستدعي {} لـ {} (بدلًا من {})
Ersatzfahrzeug {} für {} | Replacement vehicle {} for {} | {} için yedek araç {} | مركبة بديلة {} لـ {}
Dein Ersatzfahrzeug: | Your replacement vehicle: | Yedek aracın: | مركبتك البديلة:
Schlüssel im Schließfach | Key in the locker | Anahtar dolapta | المفتاح في الخزانة
Ersatz zugewiesen, Fahrer informiert | Replacement assigned, driver informed | Yedek atandı, sürücü bilgilendirildi | تم تعيين البديل وإبلاغ السائق
Nachweis | Proof | Kanıt | الإثبات
Teilweise | Partly | Kısmen | جزئيًا
Auftrag: nur fegen | Job: sweep only | Görev: sadece süpür | المهمة: كنس فقط
(wie beim letzten Objekt) | (as at the last property) | (son mülkteki gibi) | (كما في العقار السابق)
(Pflicht) | (required) | (zorunlu) | (إلزامي)
(optional) | (optional) | (isteğe bağlı) | (اختياري)
Unterschriftenfeld | Signature field | İmza alanı | حقل التوقيع
Unterschrift vor Ort (vereinbart) | Signature on site (agreed) | Yerinde imza (kararlaştırıldı) | توقيع في الموقع (متفق عليه)
Status | Status | Durum | الحالة
Streumittel | Grit material | Serpme malzemesi | مادة النثر
Menge: | Amount: | Miktar: | الكمية:
kg{} | kg{} | kg{} | كغ{}
Uhrzeit und GPS werden automatisch gespeichert. | Time and GPS are saved automatically. | Saat ve GPS otomatik kaydedilir. | يُحفظ الوقت وGPS تلقائيًا.
Nachweis speichern, weiter | Save proof, continue | Kanıtı kaydet, devam | احفظ الإثبات، استمر
Für dieses Objekt ist ein Foto Pflicht. | A photo is required for this property. | Bu mülk için fotoğraf zorunlu. | الصورة إلزامية لهذا العقار.
Bitte unterschreiben lassen. | Please get a signature. | Lütfen imza al. | يرجى أخذ التوقيع.
Speichere … | Saving … | Kaydediliyor … | جارٍ الحفظ …
Unterschrift konnte nicht gespeichert werden. Netz prüfen und erneut tippen. | Signature could not be saved. Check the network and tap again. | İmza kaydedilemedi. Ağı kontrol et ve tekrar dokun. | تعذّر حفظ التوقيع. تحقق من الشبكة واضغط مجددًا.
Was ist los? | What's wrong? | Ne oldu? | ما المشكلة؟
Notiz (optional) | Note (optional) | Not (isteğe bağlı) | ملاحظة (اختياري)
Melden und weiterfahren | Report and drive on | Bildir ve devam et | أبلغ وتابع القيادة
Foto der Tür oder des Tors, für die der Schlüssel gebraucht wird (Pflicht) | Photo of the door or gate that needs the key (required) | Anahtar gereken kapının fotoğrafı (zorunlu) | صورة الباب أو البوابة التي تحتاج المفتاح (إلزامي)
Foto (Pflicht) | Photo (required) | Fotoğraf (zorunlu) | صورة (إلزامي)
Was ist los? (Pflicht) | What's wrong? (required) | Ne oldu? (zorunlu) | ما المشكلة؟ (إلزامي)
Geht an die Einsatzzentrale und als Schlüssel-Anforderung in die Schlüsselverwaltung. | Goes to dispatch and as a key request to key management. | Operasyon merkezine ve anahtar talebi olarak anahtar yönetimine gider. | يذهب إلى مركز العمليات وكطلب مفتاح إلى إدارة المفاتيح.
Geht an die Einsatzzentrale. Das Objekt wird nicht als erledigt markiert, du fährst weiter. | Goes to dispatch. The property is not marked as done, you drive on. | Operasyon merkezine gider. Mülk bitti olarak işaretlenmez, sen devam edersin. | يذهب إلى مركز العمليات. لا يُعلَّم العقار كمنجز، وتتابع القيادة.
Ein Foto ist Pflicht. | A photo is required. | Fotoğraf zorunlu. | الصورة إلزامية.
Bitte kurz beschreiben, was los ist. | Please briefly describe what's wrong. | Lütfen ne olduğunu kısaca anlat. | يرجى وصف المشكلة باختصار.
Schlüsselverwaltung: Schlüssel für {} ({}) angefordert | Key management: key for {} ({}) requested | Anahtar yönetimi: {} ({}) için anahtar istendi | إدارة المفاتيح: طُلب مفتاح لـ {} ({})
{} meldet {}: {} | {} reports {}: {} | {} bildiriyor: {}: {} | {} يبلغ عن {}: {}
Schlüssel angefordert, Zentrale informiert | Key requested, dispatch informed | Anahtar istendi, merkez bilgilendirildi | طُلب المفتاح وأُبلغ المركز
An die Einsatzzentrale gemeldet | Reported to dispatch | Operasyon merkezine bildirildi | تم الإبلاغ إلى مركز العمليات
Schlüssel für {} liegt vor | Key for {} available | {} için anahtar mevcut | مفتاح {} متوفر
Vermerkt: Schlüssel liegt vor | Noted: key available | Not edildi: anahtar mevcut | تم التسجيل: المفتاح متوفر
Festgefahren | Stuck | Saplandı | عالق
Gesundheit | Health | Sağlık | الصحة
Bedrohung | Threat | Tehdit | تهديد
Die Einsatzzentrale und dein Einsatzleiter werden sofort benachrichtigt und melden sich. | Dispatch and your operations lead are notified immediately and will get in touch. | Operasyon merkezi ve operasyon şefin hemen bilgilendirilir ve sana ulaşır. | يتم إبلاغ مركز العمليات وقائد عملياتك فورًا وسيتواصلون معك.
Bei Verletzten zuerst 112 wählen. | If anyone is injured, call 112 first. | Yaralı varsa önce 112'yi ara. | في حال وجود مصابين اتصل بـ 112 أولًا.
Soforthilfe senden | Send emergency help | Acil yardım gönder | أرسل طلب مساعدة فورية
SOFORTHILFE {} ({}): {} | EMERGENCY {} ({}): {} | ACİL YARDIM {} ({}): {} | مساعدة فورية {} ({}): {}
Soforthilfe gesendet | Emergency help sent | Acil yardım gönderildi | تم إرسال طلب المساعدة الفورية
Erst die Nacharbeit erledigen, dann die Tour beenden | Finish the rework first, then end the route | Önce düzeltmeyi bitir, sonra turu sonlandır | أنجز إعادة العمل أولًا، ثم أنهِ الجولة
Hast du getankt? | Did you refuel? | Yakıt aldın mı? | هل تزودت بالوقود؟
Hast du beladen? | Did you load? | Yükledin mi? | هل قمت بالتحميل؟
{} Objekte bleiben offen und werden nicht als erledigt markiert. | {} properties remain open and are not marked as done. | {} mülk açık kalır ve bitti olarak işaretlenmez. | {} عقارات تبقى مفتوحة ولا تُعلَّم كمنجزة.
Ja | Yes | Evet | نعم
z. B. Tankstelle geschlossen, kein Salz am Standort | e.g. petrol station closed, no salt at the depot | örn. benzinlik kapalı, şubede tuz yok | مثلًا محطة الوقود مغلقة، لا ملح في الفرع
Angeordnet von {}: {} | Ordered by {}: {} | {} tarafından talimat: {} | بأمر من {}: {}
Warum nicht? Geht an {} | Why not? Goes to {} | Neden olmadı? {} kişisine gider | لماذا لا؟ يذهب إلى {}
Nach dem Einsatz ist nichts angeordnet. | Nothing is ordered after the operation. | Operasyondan sonra talimat yok. | لا يوجد أمر بعد العملية.
Anfahrt und Bearbeitung sind getrennt gespeichert. | Travel and work are saved separately. | Yol ve çalışma ayrı kaydedilir. | يُحفظ وقت الوصول ووقت العمل بشكل منفصل.
Bitte jede Frage mit Ja oder Nein beantworten. | Please answer each question with yes or no. | Lütfen her soruyu evet veya hayır ile yanıtla. | يرجى الإجابة على كل سؤال بنعم أو لا.
Bitte kurz den Grund angeben. | Please give a short reason. | Lütfen kısaca nedenini yaz. | يرجى ذكر السبب باختصار.
nicht getankt/beladen: | not refuelled/loaded: | yakıt alınmadı/yüklenmedi: | لم يتم التزود/التحميل:
{} beendet {}: {} von {}{} | {} ends {}: {} of {}{} | {}, {} turunu bitiriyor: {} / {}{} | {} ينهي {}: {} من {}{}
Route | Route | Rota | المسار
(nächste 9) | (next 9) | (sonraki 9) | (التسعة التالية)
Restliche Route in Google Maps{} | Remaining route in Google Maps{} | Kalan rota Google Maps'te{} | باقي المسار في خرائط Google{}
Navi | Navigation | Navigasyon | الملاحة
Heimatstandort | Home depot | Ana şube | الفرع الأساسي
Bestehende Meldung ergänzen | Add to existing report | Mevcut bildirime ekle | أضف إلى البلاغ الحالي
Neuer, anderer Schaden | New, different damage | Yeni, farklı hasar | ضرر جديد مختلف
Zu diesem Fahrzeug ist schon ein Schaden offen | There is already open damage for this vehicle | Bu araç için zaten açık bir hasar var | يوجد ضرر مفتوح بالفعل لهذه المركبة
Wenn es derselbe Schaden ist, ergänze die Meldung statt eine neue anzulegen. | If it is the same damage, add to the report instead of creating a new one. | Aynı hasarsa yeni bildirim açmak yerine mevcut bildirime ekle. | إذا كان نفس الضرر، أضف إلى البلاغ بدلًا من إنشاء بلاغ جديد.
Ja, fahrbereit | Yes, roadworthy | Evet, kullanılabilir | نعم، جاهزة للسير
Nein, nicht fahrbereit | No, not roadworthy | Hayır, kullanılamaz | لا، غير جاهزة للسير
z. B. Schild schleift links, Hydraulik verliert Öl | e.g. blade scrapes on the left, hydraulics leaking oil | örn. kürek solda sürtüyor, hidrolik yağ kaçırıyor | مثلًا الشفرة تحتك يسارًا، الهيدروليك يسرّب زيتًا
Was ist beschädigt? | What is damaged? | Ne hasarlı? | ما الذي تضرر؟
Ist das Fahrzeug noch fahrbereit? | Is the vehicle still roadworthy? | Araç hâlâ kullanılabilir mi? | هل لا تزال المركبة جاهزة للسير؟
Wie dringend? | How urgent? | Ne kadar acil? | ما مدى الاستعجال؟
Vorschlag der App | App suggestion | Uygulamanın önerisi | اقتراح التطبيق
Beschreibung | Description | Açıklama | الوصف
An die Werkstatt senden | Send to workshop | Atölyeye gönder | أرسل إلى الورشة
Ohne Beschreibung | Without description | Açıklama yok | بدون وصف
(nicht fahrbereit) | (not roadworthy) | (kullanılamaz) | (غير جاهزة للسير)
Nachtrag zum Schaden: {}, {}{} | Addendum to damage: {}, {}{} | Hasara ek: {}, {}{} | إضافة إلى الضرر: {}، {}{}
{} ergänzt Schaden an {}{} | {} adds to damage on {}{} | {}, {} hasarına ekleme yapıyor{} | {} يضيف إلى ضرر {}{}
Nachtrag an | Addendum sent to | Ek gönderildi: | الإضافة إلى
Schaden gemeldet: {}, {} ({}) | Damage reported: {}, {} ({}) | Hasar bildirildi: {}, {} ({}) | تم الإبلاغ عن ضرر: {}، {} ({})
{} meldet Schaden an {}{} | {} reports damage on {}{} | {}, {} için hasar bildiriyor{} | {} يبلغ عن ضرر في {}{}
Fahrzeug gesperrt. | Vehicle blocked. | Araç kullanım dışı. | المركبة موقوفة.
Objekt einer Tour prüfen | Check a property on a route | Bir turun mülkünü kontrol et | افحص عقارًا في جولة
Prioritätsobjekt | Priority property | Öncelikli mülk | عقار ذو أولوية
Für dieses Objekt läuft schon eine Nacharbeit | Rework is already running for this property | Bu mülk için zaten düzeltme sürüyor | إعادة العمل جارية بالفعل لهذا العقار
hat dieses Objekt noch nicht bearbeitet. Prüfen geht erst danach. | has not serviced this property yet. Checking is only possible afterwards. | bu mülkte henüz çalışmadı. Kontrol ancak sonra yapılabilir. | لم يعمل على هذا العقار بعد. الفحص ممكن فقط بعد ذلك.
noch nicht erledigt | not done yet | henüz bitmedi | لم يُنجز بعد
Nachweisfoto des Fahrers | Driver's proof photo | Sürücünün kanıt fotoğrafı | صورة إثبات السائق
Nicht in Ordnung | Not OK | Tamam değil | غير سليم
z. B. Rampe am Eingang nicht gestreut, Gehweg links voller Schnee | e.g. ramp at the entrance not gritted, pavement on the left full of snow | örn. girişteki rampa tuzlanmamış, soldaki kaldırım karla dolu | مثلًا منحدر المدخل غير مملّح، الرصيف الأيسر مليء بالثلج
Ergebnis | Result | Sonuç | النتيجة
Foto (optional) | Photo (optional) | Fotoğraf (isteğe bağlı) | صورة (اختياري)
In Ordnung, weiter | OK, continue | Tamam, devam | سليم، استمر
Foto vom Mangel (Pflicht) | Photo of the defect (required) | Eksiğin fotoğrafı (zorunlu) | صورة الخلل (إلزامي)
Welche Fläche muss nachgearbeitet werden? (Pflicht) | Which area needs rework? (required) | Hangi alan düzeltilmeli? (zorunlu) | أي مساحة تحتاج إعادة عمل؟ (إلزامي)
Das Objekt gilt danach als geprüft. | The property then counts as checked. | Mülk bundan sonra kontrol edilmiş sayılır. | يُعتبر العقار بعدها مفحوصًا.
Tour {} ist aktiv: {} muss als Nächstes zurück zu diesem Objekt und schickt dir danach ein Foto zur Freigabe. | Route {} is active: {} must go back to this property next and will then send you a photo for approval. | Tur {} aktif: {} sıradaki olarak bu mülke dönmeli ve sonra sana onay için fotoğraf gönderecek. | الجولة {} نشطة: يجب أن يعود {} إلى هذا العقار تاليًا ثم يرسل لك صورة للموافقة.
Tour {} ist nicht mehr aktiv: Es wird eine Reklamation angelegt. {} sieht den Mangel beim nächsten Einsatz an diesem Objekt. | Route {} is no longer active: a complaint will be created. {} will see the defect at this property in the next operation. | Tur {} artık aktif değil: Şikâyet oluşturulacak. {} eksikliği bir sonraki operasyonda bu mülkte görecek. | الجولة {} لم تعد نشطة: سيتم إنشاء شكوى. سيرى {} الخلل في العملية القادمة عند هذا العقار.
Nacharbeit einfordern | Request rework | Düzeltme iste | اطلب إعادة العمل
Reklamation anlegen | Create complaint | Şikâyet oluştur | أنشئ شكوى
Bitte den Mangel fotografieren. | Please photograph the defect. | Lütfen eksiğin fotoğrafını çek. | يرجى تصوير الخلل.
Bitte beschreiben, welche Fläche nachgearbeitet werden muss. | Please describe which area needs rework. | Lütfen hangi alanın düzeltilmesi gerektiğini yaz. | يرجى وصف المساحة التي تحتاج إعادة عمل.
{} prüft {} ({}): in Ordnung | {} checks {} ({}): OK | {}, {} kontrol ediyor ({}): tamam | {} يفحص {} ({}): سليم
Geprüft: in Ordnung | Checked: OK | Kontrol edildi: tamam | تم الفحص: سليم
Nacharbeit | Rework | Düzeltme | إعادة العمل
Reklamiert von {} um {} Uhr | Complaint by {} at {} | {} tarafından saat {} şikâyet edildi | اشتكى {} الساعة {}
Foto der bearbeiteten Fläche (Pflicht) | Photo of the reworked area (required) | Düzeltilen alanın fotoğrafı (zorunlu) | صورة المساحة المعاد العمل عليها (إلزامي)
Das Foto geht nur an den Kontrollfahrer. Es wird kein neuer Nachweis angelegt. | The photo goes only to the inspection driver. No new proof is created. | Fotoğraf sadece kontrol sürücüsüne gider. Yeni kanıt oluşturulmaz. | تذهب الصورة إلى سائق التفتيش فقط. لا يُنشأ إثبات جديد.
An Kontrollfahrer senden | Send to inspection driver | Kontrol sürücüsüne gönder | أرسل إلى سائق التفتيش
Bitte die bearbeitete Fläche fotografieren. | Please photograph the reworked area. | Lütfen düzeltilen alanın fotoğrafını çek. | يرجى تصوير المساحة المعاد العمل عليها.
{} meldet Nacharbeit an {} erledigt | {} reports rework at {} done | {}, {} için düzeltmenin bittiğini bildiriyor | {} يبلغ بإنجاز إعادة العمل عند {}
Foto an | Photo sent to | Fotoğraf gönderildi: | الصورة إلى
ist jetzt in Ordnung. | is OK now. | artık tamam. | سليم الآن.
{} gibt Nacharbeit an {} frei | {} approves rework at {} | {}, {} için düzeltmeyi onaylıyor | {} يوافق على إعادة العمل عند {}
Tour {} ist aktiv: {} muss erneut als Nächstes zurück. | Route {} is active: {} must go back again next. | Tur {} aktif: {} tekrar sıradaki olarak dönmeli. | الجولة {} نشطة: يجب أن يعود {} مجددًا تاليًا.
Tour {} ist nicht mehr aktiv: Es wird eine Reklamation angelegt, die {} beim nächsten Einsatz sieht. | Route {} is no longer active: a complaint is created that {} will see in the next operation. | Tur {} artık aktif değil: {} kişisinin bir sonraki operasyonda göreceği bir şikâyet oluşturulur. | الجولة {} لم تعد نشطة: تُنشأ شكوى سيراها {} في العملية القادمة.
Was ist noch nicht in Ordnung? (Pflicht) | What is still not OK? (required) | Ne hâlâ tamam değil? (zorunlu) | ما الذي لا يزال غير سليم؟ (إلزامي)
Neues Foto (optional) | New photo (optional) | Yeni fotoğraf (isteğe bağlı) | صورة جديدة (اختياري)
Weitere Nacharbeit einfordern | Request more rework | Ek düzeltme iste | اطلب إعادة عمل إضافية
Bitte beschreiben, was noch fehlt. | Please describe what is still missing. | Lütfen neyin eksik olduğunu yaz. | يرجى وصف ما لا يزال ناقصًا.
Weitere Nacharbeit: | More rework: | Ek düzeltme: | إعادة عمل إضافية:
Fahr jetzt als Nächstes zurück. | Drive back next. | Şimdi sıradaki olarak geri dön. | عد الآن كخطوة تالية.
{} fordert weitere Nacharbeit an {}: {} | {} requests more rework at {}: {} | {}, {} için ek düzeltme istiyor: {} | {} يطلب إعادة عمل إضافية عند {}: {}
Weitere Nacharbeit an | More rework sent to | Ek düzeltme gönderildi: | إعادة عمل إضافية إلى
Der Einsatzleiter {} bekommt sofort Bescheid, dass du zum Nachladen nach {} kommst, damit jemand am Streuplatz ist. | Operations lead {} is told immediately that you are coming to {} to reload, so someone is at the grit yard. | Operasyon şefi {}, yeniden yüklemek için {} şubesine geldiğini hemen öğrenir, böylece tuz deposunda biri olur. | يُبلَّغ قائد العمليات {} فورًا بأنك قادم إلى {} لإعادة التحميل، ليكون أحد في ساحة المواد.
Nachladungen erscheinen später in der Auswertung. | Reloads appear later in the evaluation. | Yeniden yüklemeler daha sonra değerlendirmede görünür. | تظهر عمليات إعادة التحميل لاحقًا في التقييم.
Melden und zurückfahren | Report and drive back | Bildir ve geri dön | أبلغ وعد
{} ({}): Streugut leer, fährt zum Nachladen | {} ({}): grit empty, driving to reload | {} ({}): malzeme bitti, yeniden yüklemeye gidiyor | {} ({}): مواد النثر فارغة، متجه لإعادة التحميل
Einsatzleiter weiß Bescheid | Operations lead knows | Operasyon şefi biliyor | قائد العمليات على علم
Streuplatz ist besetzt, du kannst direkt laden. | Grit yard is staffed, you can load straight away. | Tuz deposunda biri var, hemen yükleyebilirsin. | ساحة المواد بها شخص، يمكنك التحميل مباشرة.
{}: Streuplatz besetzt für {} | {}: grit yard staffed for {} | {}: {} için tuz deposunda biri var | {}: ساحة المواد جاهزة لـ {}
Fahrer weiß: Streuplatz besetzt | Driver knows: grit yard staffed | Sürücü biliyor: tuz deposunda biri var | السائق يعلم: ساحة المواد بها شخص
{} ({}): nachgeladen, weiter | {} ({}): reloaded, continuing | {} ({}): yeniden yüklendi, devam | {} ({}): تمت إعادة التحميل، يستمر
Nachgeladen, weiter geht es | Reloaded, off we go | Yeniden yüklendi, devam | تمت إعادة التحميل، لنستمر
Gespräch mit | Talk with | Görüşme: | حديث مع
Der Fahrer hatte den Hinweis zur letzten Reklamation bestätigt | The driver had confirmed the note on the last complaint | Sürücü son şikâyetle ilgili notu onaylamıştı | كان السائق قد أكد ملاحظة الشكوى الأخيرة
die Sprach-Hinweise waren stumm geschaltet | the spoken notes were muted | sesli notlar kapalıydı | كانت الملاحظات الصوتية مكتومة
Schon | Already | Şimdiden | بالفعل
Reklamation(en) an diesem Objekt bei diesem Fahrer. | complaint(s) at this property with this driver. | bu sürücüyle bu mülkte şikâyet. | شكوى (شكاوى) عند هذا العقار مع هذا السائق.
Erneute Reklamation an {} | Repeat complaint at {} | {} için tekrar şikâyet | شكوى متكررة عند {}
Bitte ein Gespräch über die Arbeitsweise führen. | Please have a talk about the way of working. | Lütfen çalışma şekli hakkında bir görüşme yap. | يرجى إجراء حديث حول طريقة العمل.
Gespräch ist vereinbart | Talk is arranged | Görüşme ayarlandı | تم ترتيب الحديث
{}: Gespräch mit {} vereinbart | {}: talk with {} arranged | {}: {} ile görüşme ayarlandı | {}: تم ترتيب حديث مع {}
Vermerkt | Noted | Not edildi | تم التسجيل
{} hat die Reklamation vom letzten Einsatz gelesen | {} has read the complaint from the last operation | {} son operasyondaki şikâyeti okudu | قرأ {} شكوى العملية الأخيرة
Keine Touren vorhanden | No routes available | Tur yok | لا توجد جولات
z. B. Gehweg vor dem Eingang nicht gestreut | e.g. pavement in front of the entrance not gritted | örn. giriş önündeki kaldırım tuzlanmamış | مثلًا الرصيف أمام المدخل غير مملّح
Objekt | Property | Mülk | العقار
Was wird bemängelt? | What is the complaint? | Şikâyet ne? | ما هي الشكوى؟
Während der Tour und bis eine Stunde nach Einsatzende geht die Reklamation direkt an den ursprünglichen Fahrer. Danach an die Reklamationsbereitschaft. | During the route and up to one hour after the operation ends, the complaint goes straight to the original driver. After that to the complaint standby. | Tur sırasında ve operasyon bitiminden bir saat sonrasına kadar şikâyet doğrudan asıl sürücüye gider. Sonrasında şikâyet nöbetine. | خلال الجولة وحتى ساعة بعد انتهاء العملية تذهب الشكوى مباشرة إلى السائق الأصلي. بعد ذلك إلى استعداد الشكاوى.
Reklamation senden | Send complaint | Şikâyeti gönder | أرسل الشكوى
Diese Tour hat keine Objekte. | This route has no properties. | Bu turda mülk yok. | هذه الجولة ليس بها عقارات.
Bitte kurz beschreiben, was bemängelt wird. | Please briefly describe the complaint. | Lütfen şikâyeti kısaca anlat. | يرجى وصف الشكوى باختصار.
Direkt an | Straight to | Doğrudan: | مباشرة إلى
An Bereitschaft: | To standby: | Nöbetçiye: | إلى الاستعداد:
Kein passender Fahrer, bitte entscheiden | No suitable driver, please decide | Uygun sürücü yok, lütfen karar ver | لا يوجد سائق مناسب، يرجى القرار
fährt zurück | is going back | geri dönüyor | يعود
kann nicht | can't | yapamıyor | لا يستطيع
{} zur Reklamation: {}{} | {} on the complaint: {}{} | {} şikâyet hakkında: {}{} | {} بشأن الشكوى: {}{}
Reklamation erledigt von {} | Complaint resolved by {} | Şikâyeti {} çözdü | حلّ {} الشكوى
Fahrer für Reklamation | Driver for complaint | Şikâyet için sürücü | سائق للشكوى
Für {} und {} ist keine passende Reklamationsbereitschaft verfügbar. | No suitable complaint standby is available for {} and {}. | {} ve {} için uygun şikâyet nöbetçisi yok. | لا يوجد استعداد شكاوى مناسب لـ {} و{}.
Die Stunde ist eine Leitlinie, keine Sperre. Du kannst auch den ursprünglichen Fahrer wählen. | The hour is a guideline, not a lock. You can also choose the original driver. | Bir saat bir kural değil, yönergedir. Asıl sürücüyü de seçebilirsin. | الساعة إرشاد وليست قيدًا. يمكنك أيضًا اختيار السائق الأصلي.
Zuweisen | Assign | Ata | عيّن
Reklamation zugewiesen an {} | Complaint assigned to {} | Şikâyet {} kişisine atandı | أُسندت الشكوى إلى {}
Reklamationsbereitschaft | Complaint standby | Şikâyet nöbeti | استعداد الشكاوى
eingeteilt {} | assigned {} | atanan {} | المعيَّن {}
Bis 3 cm | Up to 3 cm | 3 cm'ye kadar | حتى 3 سم
Über 10 cm | Over 10 cm | 10 cm üzeri | أكثر من 10 سم
Keine Fahrer an diesem Standort. | No drivers at this depot. | Bu şubede sürücü yok. | لا يوجد سائقون في هذا الفرع.
wer ist bereit? | who is ready? | kim hazır? | من جاهز؟
Tatsächliche Schneelage | Actual snow conditions | Gerçek kar durumu | حالة الثلج الفعلية
Du legst fest, wie viele Fahrer je Art bereitstehen. Die App verteilt Reklamationen an den Fahrer mit den wenigsten offenen Fällen. | You decide how many drivers per type are on standby. The app gives complaints to the driver with the fewest open cases. | Tür başına kaç sürücünün hazır bekleyeceğini sen belirlersin. Uygulama şikâyetleri en az açık vakası olan sürücüye dağıtır. | أنت تحدد عدد السائقين المستعدين لكل نوع. يوزع التطبيق الشكاوى على السائق صاحب أقل عدد من الحالات المفتوحة.
{} teilt Reklamationsbereitschaft ein: {} Fahrer | {} assigns complaint standby: {} drivers | {} şikâyet nöbeti atıyor: {} sürücü | {} يعيّن استعداد الشكاوى: {} سائقين
Fahrer in Reklamationsbereitschaft | Drivers on complaint standby | Şikâyet nöbetindeki sürücüler | سائقون في استعداد الشكاوى
Zielwerte | Targets | Hedef değerler | القيم المستهدفة
Diese Werte legst du vor dem Einsatz fest. Die Note misst den Einsatz daran. | You set these values before the operation. The grade measures the operation against them. | Bu değerleri operasyondan önce belirlersin. Not, operasyonu bunlara göre ölçer. | تحدد هذه القيم قبل العملية. تقيس الدرجة العملية على أساسها.
Ruf bis Ankunft am Standort, Ziel in Minuten | Call to arrival at depot, target in minutes | Çağrıdan şubeye varışa, hedef dakika | من الاستدعاء حتى الوصول إلى الفرع، الهدف بالدقائق
Toleranz auf die Soll-Zeit der Tour in Prozent | Tolerance on the route's target time in percent | Turun hedef süresine yüzde tolerans | التسامح في الوقت المحدد للجولة بالنسبة المئوية
Speichern | Save | Kaydet | حفظ
Zielwerte geändert: Ankunft {} Min, Toleranz {} % | Targets changed: arrival {} min, tolerance {} % | Hedefler değişti: varış {} dk, tolerans %{} | تم تغيير الأهداف: الوصول {} دقيقة، التسامح {}٪
Zielwerte gespeichert | Targets saved | Hedefler kaydedildi | تم حفظ الأهداف
Zentrale zu {} ({}): {} | Dispatch to {} ({}): {} | Merkezden {} ({}): {} | المركز إلى {} ({}): {}
Gerade in Reparatur | Busy with a repair | Şu an tamirde | مشغول بإصلاح
gerade in Reparatur, meldet sich in 15 Min | busy with a repair, will get back in 15 min | şu an tamirde, 15 dakikaya döner | مشغول بإصلاح، سيرد خلال 15 دقيقة
Gerade in einer Reparatur. Ich melde mich in 15 Minuten. | Busy with a repair. I'll get back in 15 minutes. | Şu an bir tamirdeyim. 15 dakikaya dönerim. | مشغول بإصلاح. سأرد خلال 15 دقيقة.
{} zu {}: meldet sich in 15 Min | {} to {}: will get back in 15 min | {}, {} için: 15 dakikaya döner | {} إلى {}: سيرد خلال 15 دقيقة
Fahrer sieht: meldet sich in 15 Min | Driver sees: will get back in 15 min | Sürücü görüyor: 15 dakikaya döner | يرى السائق: سيرد خلال 15 دقيقة
Weitergegeben an | Passed on to | Aktarıldı: | حُوِّل إلى
{} gibt Schaden {} an {} | {} passes damage {} to {} | {}, {} hasarını {} kişisine aktarıyor | {} يحوّل الضرر {} إلى {}
{} zu {}: {} | {} to {}: {} | {}, {} için: {} | {} إلى {}: {}
Fahrzeugakte | Vehicle file | Araç dosyası | ملف المركبة
Foto Nachtrag | Addendum photo | Ek fotoğraf | صورة الإضافة
Nachtrag {} | Addendum {} | Ek {} | إضافة {}
Freigabe | Release | Serbest bırakma | الإفراج
Annehmen | Accept | Kabul et | قبول
Reparatur starten | Start repair | Tamiri başlat | ابدأ الإصلاح
Fahrzeug freigeben | Release vehicle | Aracı serbest bırak | أفرج عن المركبة
Noch keine Einträge. | No entries yet. | Henüz kayıt yok. | لا توجد إدخالات بعد.
Standort {}{} | Depot {}{} | Şube {}{} | الفرع {}{}
Reparatur gestartet: | Repair started: | Tamir başladı: | بدأ الإصلاح:
Repariert und freigegeben: | Repaired and released: | Tamir edildi ve serbest bırakıldı: | تم الإصلاح والإفراج:
Das Fahrzeug ist repariert und wieder fahrbereit. | The vehicle is repaired and roadworthy again. | Araç tamir edildi ve yeniden kullanılabilir. | تم إصلاح المركبة وهي جاهزة للسير مجددًا.
Werkstatt gibt {} frei | Workshop releases {} | Atölye {} aracını serbest bırakıyor | الورشة تفرج عن {}
Gespräch nötig: {}, erneute Reklamation an {} | Talk needed: {}, repeat complaint at {} | Görüşme gerekli: {}, {} için tekrar şikâyet | مطلوب حديث: {}، شكوى متكررة عند {}
vom Kontrollfahrer | by the inspection driver | kontrol sürücüsünden | من سائق التفتيش
Reklamation {}{}: {} → {} | Complaint {}{}: {} → {} | Şikâyet {}{}: {} → {} | شكوى {}{}: {} ← {}
ZUSAGE | ACCEPT | KABUL | قبول
NICHT VERFÜGBAR | NOT AVAILABLE | MÜSAİT DEĞİL | غير متاح
Das hat nicht geklappt: | That didn't work: | Bu olmadı: | لم ينجح ذلك:
Bestätigen jetzt durch Schieben | Confirm now by sliding | Artık kaydırarak onayla | التأكيد الآن بالسحب
Bestätigen jetzt durch Tippen | Confirm now by tapping | Artık dokunarak onayla | التأكيد الآن بالنقر
Zum Bestätigen den orangen Knopf nach rechts schieben | Slide the orange button to the right to confirm | Onaylamak için turuncu düğmeyi sağa kaydır | للتأكيد اسحب الزر البرتقالي إلى اليمين
Einsatzruf Tour {} von {} | Call-out route {} from {} | Göreve çağrı tur {}, {} tarafından | استدعاء للجولة {} من {}
{} Tour {}, {} | {} route {}, {} | {} tur {}, {} | {} الجولة {}، {}
Nacharbeit an {}: {} | Rework at {}: {} | {} için düzeltme: {} | إعادة العمل عند {}: {}
Nächstes Objekt {} von {}: {} | Next property {} of {}: {} | Sıradaki mülk {} / {}: {} | العقار التالي {} من {}: {}
Streuplatz ist besetzt ({}) | Grit yard is staffed ({}) | Tuz deposunda biri var ({}) | ساحة المواد بها شخص ({})
Reklamation an {}: {}. Kannst du zurückfahren? | Complaint at {}: {}. Can you go back? | {} için şikâyet: {}. Geri dönebilir misin? | شكوى عند {}: {}. هل يمكنك العودة؟
Nachricht von {}: {}. {} | Message from {}: {}. {} | {} kişisinden mesaj: {}. {} | رسالة من {}: {}. {}
Kontrollfahrt angefragt von {}, Start {} Uhr, {} Punkte | Inspection drive requested by {}, start {}, {} points | {} kontrol turu istedi, başlangıç saat {}, {} nokta | طلب {} جولة تفتيش، البدء الساعة {}، {} نقاط
{} von {}, Tour {}{}{} | {} from {}, route {}{}{} | {}, {} tarafından, tur {}{}{} | {} من {}، الجولة {}{}{}
Schaden {}, {}{}: {} | Damage {}, {}{}: {} | Hasar {}, {}{}: {} | الضرر {}، {}{}: {}
{} ruft {} (Demo) | {} calls {} (demo) | {}, {} çağırıyor (demo) | {} يستدعي {} (تجريبي)
Eingang nicht gestreut (Demo) | Entrance not gritted (demo) | Giriş tuzlanmamış (demo) | المدخل غير مملّح (تجريبي)
{} fragt Kontrollfahrt an (Demo) | {} requests inspection drive (demo) | {} kontrol turu istiyor (demo) | {} يطلب جولة تفتيش (تجريبي)
kein GPS | no GPS | GPS yok | لا يوجد GPS
Tor verschlossen | Gate locked | Kapı kilitli | البوابة مغلقة
{} meldet: kein Zugang (Demo) | {} reports: no access (demo) | {} bildiriyor: giriş yok (demo) | {} يبلغ: لا يوجد دخول (تجريبي)
Streuteller dreht nicht (Demo) | Spreader disc not turning (demo) | Serpme diski dönmüyor (demo) | قرص الناثرة لا يدور (تجريبي)
Demo | Demo | Demo | تجريبي
Schaden {} (Demo) | Damage {} (demo) | Hasar {} (demo) | الضرر {} (تجريبي)
{} fragt Einsatz {} bei der Gebietsleitung an: {} (Demo) | {} requests operation {} from area management: {} (demo) | {}, bölge yönetiminden {} operasyonu istiyor: {} (demo) | {} يطلب العملية {} من إدارة المنطقة: {} (تجريبي)
{} stimmt Einsatz {} zu: {} (Demo) | {} approves operation {}: {} (demo) | {}, {} operasyonunu onaylıyor: {} (demo) | {} يوافق على العملية {}: {} (تجريبي)
SOFORTHILFE {} ({}): Festgefahren (Demo) | EMERGENCY {} ({}): stuck (demo) | ACİL YARDIM {} ({}): saplandı (demo) | مساعدة فورية {} ({}): عالق (تجريبي)
Offline | Offline | Çevrimdışı | غير متصل
{} Änderung{} warten | {1} change(s) waiting | {1} değişiklik bekliyor | {1} تغييرات بالانتظار
Speichere {} Änderung{} … | Saving {1} change(s) … | {1} değişiklik kaydediliyor … | جارٍ حفظ {1} تغييرات …
Live verbunden | Live connected | Canlı bağlı | متصل مباشرة
Änderungen sind sofort für alle sichtbar | Changes are visible to everyone immediately | Değişiklikler herkese anında görünür | التغييرات مرئية للجميع فورًا
Winterdienst | Winter service | Kış hizmeti | خدمة الشتاء
Lade Daten … | Loading data … | Veriler yükleniyor … | جارٍ تحميل البيانات …
Verbinde … | Connecting … | Bağlanıyor … | جارٍ الاتصال …
Dafür fehlt dir die Berechtigung. | You don't have permission for that. | Bunun için yetkin yok. | ليس لديك صلاحية لذلك.
Speichern fehlgeschlagen: | Saving failed: | Kaydetme başarısız: | فشل الحفظ:
Daten konnten nicht geladen werden: {} | Data could not be loaded: {} | Veriler yüklenemedi: {} | تعذّر تحميل البيانات: {}
Erneut versuchen | Try again | Tekrar dene | حاول مجددًا
Neue Interaktion. | New interaction. | Yeni etkileşim. | تفاعل جديد.
Normal | Normal | Normal | عادي
Schnell | Fast | Hızlı | سريع
Sehr schnell | Very fast | Çok hızlı | سريع جدًا
Stunden | hours | saat | ساعات
Ausnahmen | exceptions | istisna | استثناءات
Grad | degrees | derece | درجة
Das Mikrofon ist nicht freigegeben. In den Browser-Einstellungen das Mikrofon für diese Seite erlauben. Bis dahin unten tippen. | The microphone is not allowed. Allow the microphone for this page in the browser settings. Until then, type below. | Mikrofon izni yok. Tarayıcı ayarlarında bu sayfa için mikrofona izin ver. O zamana kadar aşağıya yaz. | الميكروفون غير مسموح. اسمح بالميكروفون لهذه الصفحة في إعدادات المتصفح. حتى ذلك الحين اكتب في الأسفل.
Ja oder nein? | Yes or no? | Evet mi hayır mı? | نعم أم لا؟
Ich habe noch nichts gesagt. | I haven't said anything yet. | Henüz bir şey söylemedim. | لم أقل شيئًا بعد.
Nicht verstanden. | Didn't understand. | Anlamadım. | لم أفهم.
Nicht verstanden. Frag zum Beispiel: Wie viele Touren sind draußen? | Didn't understand. Ask for example: How many routes are out? | Anlamadım. Örneğin sor: Kaç tur dışarıda? | لم أفهم. اسأل مثلًا: كم جولة في الخارج؟
Moment, erst die laufende Sache. | One moment, first the current task. | Bir dakika, önce mevcut iş. | لحظة، أولًا المهمة الحالية.
Das hat nicht geklappt. Bitte am Bildschirm prüfen. | That didn't work. Please check on the screen. | Bu olmadı. Lütfen ekranda kontrol et. | لم ينجح ذلك. يرجى التحقق على الشاشة.
allen Standorten zusammen | all depots together | tüm şubelerde toplam | جميع الفروع معًا
deinem Standort | your depot | şubende | فرعك
{} von {} Objekten erledigt, noch {}. | {} of {} properties done, {} left. | {} / {} mülk bitti, kalan {}. | تم إنجاز {} من {} عقارات، يتبقى {}.
Gerade läuft kein Einsatz. | No operation is running right now. | Şu anda operasyon yok. | لا توجد عملية جارية حاليًا.
kein Einsatz | no operation | operasyon yok | لا عملية
Tour {}: {}. | Route {}: {}. | Tur {}: {}. | الجولة {}: {}.
Bei deinem Tempo etwa {} Minuten. | At your pace about {} minutes. | Senin hızınla yaklaşık {} dakika. | بسرعتك حوالي {} دقيقة.
Nächstes: | Next: | Sıradaki: | التالي:
Ein Schlüsselobjekt | One key property | Bir anahtarlı mülk | عقار واحد بمفتاح
Schlüsselobjekte | key properties | anahtarlı mülk | عقارات بمفتاح
{} noch offen. | {} still open. | {} hâlâ açık. | {} لا تزال مفتوحة.
Noch {} von {} Objekten.{}{}{} Danach: {}. | {} of {} properties left.{}{}{} Afterwards: {}. | {} / {} mülk kaldı.{}{}{} Sonra: {}. | يتبقى {} من {} عقارات.{}{}{} بعد ذلك: {}.
keine Fläche hinterlegt | no area stored | kayıtlı alan yok | لا توجد مساحة مسجلة
Kein offenes Objekt. | No open property. | Açık mülk yok. | لا يوجد عقار مفتوح.
{}: Schlüssel {}. {} | {}: key {}. {} | {}: anahtar {}. {} | {}: المفتاح {}. {}
Später kommen noch | Still to come later | Daha sonra gelecek | سيأتي لاحقًا
Schlüsselobjekte. | key properties. | anahtarlı mülk. | عقارات بمفتاح.
{} ist kein Schlüsselobjekt.{} | {} is not a key property.{} | {} anahtarlı mülk değil.{} | {} ليس عقارًا بمفتاح.{}
Objekt {}: {}, {}. Frist {}. | Property {}: {}, {}. Deadline {}. | Mülk {}: {}, {}. Son saat {}. | العقار {}: {}، {}. الموعد النهائي {}.
Kein Auftrag. | No job. | Görev yok. | لا توجد مهمة.
Letztes Mal: | Last time: | Geçen sefer: | المرة الماضية:
Am nächsten Objekt gab es keine Reklamation. | There was no complaint at the next property. | Sıradaki mülkte şikâyet yoktu. | لم تكن هناك شكوى عند العقار التالي.
Kontrollfahrt: {} von {} Punkten. | Inspection drive: {} of {} points. | Kontrol turu: {} / {} nokta. | جولة التفتيش: {} من {} نقاط.
Keine offene Kontrollfahrt. | No open inspection drive. | Açık kontrol turu yok. | لا توجد جولة تفتيش مفتوحة.
Kontrollroute: noch {}, als Nächstes {}. | Inspection route: {} left, next {}. | Kontrol rotası: kalan {}, sıradaki {}. | مسار التفتيش: يتبقى {}، التالي {}.
{} Nacharbeit offen. | {} rework open. | {} düzeltme açık. | {} إعادة عمل مفتوحة.
Tour {}, {}, Fahrer {}: {}. | Route {}, {}, driver {}: {}. | Tur {}, {}, sürücü {}: {}. | الجولة {}، {}، السائق {}: {}.
{} von {} Objekten erledigt. | {} of {} properties done. | {} / {} mülk bitti. | تم إنجاز {} من {} عقارات.
Eine Tour {} {} kenne ich nicht. | I don't know a route {} {}. | {} {} diye bir tur bilmiyorum. | لا أعرف جولة باسم {} {}.
Gerade liegt nichts an. | Nothing pending right now. | Şu anda bekleyen bir şey yok. | لا يوجد شيء معلق حاليًا.
liegt eine Meldung | there is one report | bir bildirim var | يوجد بلاغ واحد
Meldungen | Reports | Bildirimler | البلاغات
Davon dringend: | Urgent: | Acil olanlar: | منها عاجلة:
Es {} an. {} Ich gehe sie mit dir durch. | {}. {} I'll go through them with you. | {}. {} Seninle birlikte üzerinden geçeceğim. | {}. {} سأمر عليها معك.
Keine Reklamation ist offen | No complaint is open | Açık şikâyet yok | لا توجد شكوى مفتوحة
Eine Reklamation ist offen | One complaint is open | Bir şikâyet açık | توجد شكوى مفتوحة واحدة
Reklamationen sind offen | complaints are open | şikâyet açık | شكاوى مفتوحة
Eine braucht | One needs | Biri ihtiyaç duyuyor | واحدة تحتاج
{} deine Entscheidung, weil kein passender Fahrer da ist. | {} your decision because there is no suitable driver. | {} senin kararına, çünkü uygun sürücü yok. | {} قرارك لعدم وجود سائق مناسب.
{} von {}, Tour {}{} | {} from {}, route {}{} | {}, {} tarafından, tur {}{} | {} من {}، الجولة {}{}
Offen bei der Zentrale: {}. | Open at dispatch: {}. | Merkezde açık: {}. | مفتوح لدى المركز: {}.
Bei der Zentrale ist kein Fall offen. | No case is open at dispatch. | Merkezde açık vaka yok. | لا توجد حالة مفتوحة لدى المركز.
{}: keine Kontrollfahrt. | {}: no inspection drive. | {}: kontrol turu yok. | {}: لا توجد جولة تفتيش.
Notiz: | Note: | Not: | ملاحظة:
{}: Befund von {}, {}, {} empfohlen{}.{} | {}: findings from {}, {}, {} recommended{}.{} | {}: {} tespiti, {}, {} önerildi{}.{} | {}: نتائج من {}، {}، {} موصى بها{}.{}
{}: Kontrollfahrt angefragt, {} hat noch nicht bestätigt. | {}: inspection drive requested, {} has not confirmed yet. | {}: kontrol turu istendi, {} henüz onaylamadı. | {}: طُلبت جولة تفتيش، لم يؤكد {} بعد.
{}: {} ist unterwegs, {} von {} Punkten erfasst. | {}: {} is on the way, {} of {} points recorded. | {}: {} yolda, {} / {} nokta kaydedildi. | {}: {} في الطريق، تم تسجيل {} من {} نقاط.
Ich habe gerade keine Wetterdaten. | I have no weather data right now. | Şu anda hava verim yok. | ليس لدي بيانات طقس حاليًا.
ohne Messwert | no reading | ölçüm yok | بدون قراءة
Amtliche Warnung: | Official warning: | Resmî uyarı: | تحذير رسمي:
Keine amtliche Warnung. | No official warning. | Resmî uyarı yok. | لا يوجد تحذير رسمي.
keine Einschätzung | no assessment | değerlendirme yok | لا يوجد تقييم
Für {} gibt es noch keine Bewertung. Die entsteht, sobald Touren gefahren werden. | There is no rating for {} yet. It is created as soon as routes are driven. | {} için henüz puan yok. Turlar yapılınca oluşur. | لا يوجد تقييم لـ {} بعد. يُنشأ بمجرد تنفيذ الجولات.
Bewertung {}: Note {}. | Rating {}: grade {}. | Puan {}: not {}. | التقييم {}: الدرجة {}.
Offen bei der Gebietsleitung: {}. | Open with area management: {}. | Bölge yönetiminde açık: {}. | مفتوح لدى إدارة المنطقة: {}.
Es liegt keine offene Anfrage bei der Gebietsleitung. | There is no open request with area management. | Bölge yönetiminde açık talep yok. | لا يوجد طلب مفتوح لدى إدارة المنطقة.
In | In | İçinde | في
Keine Antwort auf den Einsatzruf: {}. | No answer to the call-out: {}. | Göreve çağrıya yanıt yok: {}. | لا رد على الاستدعاء: {}.
{} gibt es keine Tour ohne Antwort. | {} there is no route without an answer. | {} yanıtsız tur yok. | {} لا توجد جولة بدون رد.
Nicht verfügbar: {}. | Not available: {}. | Müsait değil: {}. | غير متاح: {}.
Niemand hat abgesagt. | Nobody has declined. | Kimse iptal etmedi. | لم يعتذر أحد.
{} {} von {} fertig. | {} {} of {} done. | {} {} / {} bitti. | {} {} من {} منتهية.
{} {} verbindlich gerufen, {} davon noch ohne Zusage. | {} {} called bindingly, {} of them not yet accepted. | {} {} kesin çağrıldı, {} tanesi henüz kabul etmedi. | {} {} مستدعاة بشكل ملزم، {} منها دون قبول بعد.
{} ist gerade keine Tour draußen. | {} no route is out right now. | {} şu anda dışarıda tur yok. | {} لا توجد جولة في الخارج حاليًا.
unterwegs zum Start | on the way to the start | başlangıca gidiyor | في الطريق إلى نقطة البدء
{} mit {}{} | {} with {}{} | {}, {} ile{} | {} مع {}{}
und {} weitere | and {} more | ve {} tane daha | و{} آخرين
Draußen sind {}{}. | Out are {}{}. | Dışarıda: {}{}. | في الخارج: {}{}.
{} ist keine der {} Touren draußen | {} none of the {} routes is out | {} {} turun hiçbiri dışarıda değil | {} لا توجد أي من الجولات الـ {} في الخارج
{} {} von {} Touren draußen | {} {} of {} routes out | {} {} / {} tur dışarıda | {} {} من {} جولات في الخارج
{} aktiv, {} auf dem Weg oder angekommen | {} active, {} on the way or arrived | {} aktif, {} yolda veya vardı | {} نشطة، {} في الطريق أو وصلت
Fertig: {}. | Done: {}. | Biten: {}. | منتهية: {}.
Gerufen, aber noch nicht zugesagt: {}. | Called but not yet accepted: {}. | Çağrıldı ama henüz kabul etmedi: {}. | مستدعاة ولم تقبل بعد: {}.
Ohne Antwort: {}. | Without answer: {}. | Yanıtsız: {}. | بدون رد: {}.
Es ist | It is | Saat | الساعة الآن
Uhr. | o'clock. | . | .
Du bist {}, {}{}. | You are {}, {}{}. | Sen {}, {}{}. | أنت {}، {}{}.
Dir ist keine Tour zugeordnet. | No route is assigned to you. | Sana atanmış tur yok. | لا توجد جولة مخصصة لك.
Tour {}, {} von {} erledigt. | Route {}, {} of {} done. | Tur {}, {} / {} bitti. | الجولة {}، تم إنجاز {} من {}.
Tour {}, {}. | Route {}, {}. | Tur {}, {}. | الجولة {}، {}.
Eine Kontrollfahrt ist offen. | One inspection drive is open. | Bir kontrol turu açık. | توجد جولة تفتيش مفتوحة.
Ein Fall | One case | Bir vaka | حالة واحدة
{} offen. | {} open. | {} açık. | {} مفتوحة.
Keine der {} Touren ist draußen. | None of the {} routes is out. | {} turun hiçbiri dışarıda değil. | لا توجد أي من الجولات الـ {} في الخارج.
Eine | One | Bir | واحدة
{} von {} Touren {} draußen. | {} of {} routes {} out. | {} / {} tur {} dışarıda. | {} من {} جولات {} في الخارج.
Ich sage dir das nächste Objekt an, Schlüssel, Flächen und Reklamationen vom letzten Mal. Frag: Was steht noch an? Wie lange noch? Flächen? Sag: Streugut leer, Nachgeladen, Erledigt, Hindernis, Soforthilfe, Hinweise aus. Beenden: Schneemann aus. | I'll announce the next property, keys, areas and complaints from last time. Ask: What's left? How much longer? Areas? Say: Grit empty, Reloaded, Done, Obstacle, Emergency help, Notes off. To stop: Snowman off. | Sana sıradaki mülkü, anahtarları, alanları ve geçen seferki şikâyetleri söylerim. Sor: Daha ne var? Ne kadar kaldı? Alanlar? De ki: Malzeme bitti, Yeniden yüklendi, Bitti, Engel, Acil yardım, Notlar kapalı. Bitirmek için: Kardan adam kapat. | سأخبرك بالعقار التالي والمفاتيح والمساحات وشكاوى المرة الماضية. اسأل: ماذا تبقى؟ كم من الوقت بعد؟ المساحات؟ قل: مواد النثر فارغة، تمت إعادة التحميل، منجز، عائق، مساعدة فورية، أوقف الملاحظات. للإنهاء: أوقف رجل الثلج.
Ich sage neue Meldungen an und lese die Antworten vor, die auf dem Bildschirm stehen. Antwort per Nummer oder Stichwort. Beenden: Schneemann aus. | I'll announce new reports and read out the answers shown on the screen. Answer with a number or keyword. To stop: Snowman off. | Yeni bildirimleri söyler ve ekrandaki yanıtları okurum. Numara veya anahtar kelimeyle yanıtla. Bitirmek için: Kardan adam kapat. | سأعلن البلاغات الجديدة وأقرأ الإجابات الظاهرة على الشاشة. أجب برقم أو كلمة. للإنهاء: أوقف رجل الثلج.
Für die Geschäftsführung gebe ich nur Auskunft. | For management I only give information. | Genel müdürlük için sadece bilgi veririm. | للإدارة العليا أقدم المعلومات فقط.
Befehle: Einsatz vorbereiten, Kontrollfahrt anfragen, Einschätzung beobachten, Öffne Tour S 2. | Commands: Prepare operation, Request inspection drive, Assessment monitor, Open route S 2. | Komutlar: Operasyonu hazırla, Kontrol turu iste, Değerlendirme izle, Tur S 2'yi aç. | الأوامر: جهّز العملية، اطلب جولة تفتيش، التقييم مراقبة، افتح الجولة S 2.
Befehle: Kontrollfahrt anfragen, Einsatz empfehlen für Spandau, Öffne Tour S 2. | Commands: Request inspection drive, Recommend operation for Spandau, Open route S 2. | Komutlar: Kontrol turu iste, Spandau için operasyon öner, Tur S 2'yi aç. | الأوامر: اطلب جولة تفتيش، أوصِ بالعملية لـ Spandau، افتح الجولة S 2.
Ich sage neue Meldungen an und frage, was zu tun ist. Antwort: Ja, Nein, Später, oder Abbrechen.{} Fragen: Wie viele Touren sind draußen? Wer hat nicht geantwortet? Wie läuft Tour S 2? Was liegt an? Befund, Wetter, Reklamationen.{} Beenden: Schneemann aus. | I'll announce new reports and ask what to do. Answer: Yes, No, Later, or Cancel.{} Questions: How many routes are out? Who hasn't answered? How is route S 2 going? What's pending? Findings, weather, complaints.{} To stop: Snowman off. | Yeni bildirimleri söyler ve ne yapılacağını sorarım. Yanıt: Evet, Hayır, Sonra veya İptal.{} Sorular: Kaç tur dışarıda? Kim yanıt vermedi? Tur S 2 nasıl gidiyor? Ne bekliyor? Tespit, hava durumu, şikâyetler.{} Bitirmek için: Kardan adam kapat. | سأعلن البلاغات الجديدة وأسأل عما يجب فعله. الإجابة: نعم، لا، لاحقًا، أو إلغاء.{} أسئلة: كم جولة في الخارج؟ من لم يرد؟ كيف تسير الجولة S 2؟ ما المعلق؟ النتائج، الطقس، الشكاوى.{} للإنهاء: أوقف رجل الثلج.
Das ging nicht. Bitte am Bildschirm prüfen. | That didn't work. Please check on the screen. | Bu olmadı. Lütfen ekranda kontrol et. | لم ينجح ذلك. يرجى التحقق على الشاشة.
Keine Antwort, es bleibt auf dem Bildschirm. | No answer, it stays on the screen. | Yanıt yok, ekranda kalıyor. | لا رد، سيبقى على الشاشة.
Hat sich erledigt. | Already taken care of. | Halledilmiş. | تم التعامل معه.
Gut, nichts geändert. | OK, nothing changed. | Tamam, hiçbir şey değişmedi. | حسنًا، لم يتغير شيء.
Ausgerufen wird vom Einsatzleiter am Standort. | The operations lead at the depot calls it out. | Başlatmayı şubedeki operasyon şefi yapar. | يطلقها قائد العمليات في الفرع.
Abgebrochen, nichts gesendet. | Cancelled, nothing sent. | İptal edildi, hiçbir şey gönderilmedi. | تم الإلغاء، لم يُرسل شيء.
Welche Touren? Alle, empfohlene, oder Touren nennen. | Which routes? All, recommended, or name routes. | Hangi turlar? Hepsi, önerilenler veya tur adı söyle. | أي جولات؟ الكل، الموصى بها، أو اذكر الجولات.
Passt, alle, empfohlene, oder Touren nennen. | Fine, all, recommended, or name routes. | Tamam, hepsi, önerilenler veya tur adı söyle. | حسنًا، الكل، الموصى بها، أو اذكر الجولات.
Einsatz, Bereitschaft oder Vorwarnung? | Operation, standby or pre-warning? | Operasyon, hazır bekleme veya ön uyarı? | عملية، استعداد أم إنذار مسبق؟
Start sofort? | Start immediately? | Hemen başlasın mı? | البدء فورًا؟
Start um | Start at | Başlangıç saati | البدء الساعة
Bereithalten von {} bis {}? | Standby from {} to {}? | {} ile {} arası hazır beklesin mi? | الاستعداد من {} إلى {}؟
Sofort, oder eine Uhrzeit wie 5 Uhr 30. | Immediately, or a time like 5:30. | Hemen veya 5:30 gibi bir saat. | فورًا، أو وقت مثل 5:30.
Zum Beispiel: von 4 bis 8 Uhr. | For example: from 4 to 8. | Örneğin: 4'ten 8'e. | مثلًا: من 4 إلى 8.
Fegen, streuen oder beides? | Sweep, grit or both? | Süpür, tuzla veya ikisi? | كنس، نثر الملح أم كلاهما؟
starten? | start? | başlasın mı? | البدء؟
Am Standort oder direkt am ersten Objekt? | At the depot or directly at the first property? | Şubede mi, doğrudan ilk mülkte mi? | في الفرع أم مباشرة عند العقار الأول؟
Danach | Afterwards | Sonra | بعد ذلك
Tanken und beladen, nur tanken, nur beladen, oder nichts? | Refuel and load, refuel only, load only, or nothing? | Yakıt al ve yükle, sadece yakıt, sadece yükle veya hiçbiri? | التزود والتحميل، التزود فقط، التحميل فقط، أم لا شيء؟
Hinweis an die Fahrer? | Note to the drivers? | Sürücülere not? | ملاحظة للسائقين؟
Sag den Hinweis, oder: kein Hinweis. | Say the note, or: no note. | Notu söyle veya: not yok. | قل الملاحظة، أو: لا ملاحظة.
Senden, oder sag, was du ändern willst. | Send, or say what you want to change. | Gönder veya neyi değiştirmek istediğini söyle. | أرسل، أو قل ما تريد تغييره.
Gesendet. | Sent. | Gönderildi. | تم الإرسال.
Kein {} frei. Bitte am Bildschirm entscheiden. | No {} free. Please decide on the screen. | Boş {} yok. Lütfen ekranda karar ver. | لا يوجد {} متاح. يرجى القرار على الشاشة.
Ja, oder einen anderen {} nennen. | Yes, or name another {}. | Evet veya başka bir {} söyle. | نعم، أو اذكر {} آخر.
Kontrollfahrt für alle Standorte? | Inspection drive for all depots? | Tüm şubeler için kontrol turu? | جولة تفتيش لجميع الفروع؟
Alle, oder Standorte nennen. | All, or name depots. | Hepsi veya şube adı söyle. | الكل، أو اذكر الفروع.
Start {}? | Start {}? | Başlangıç {}? | البدء {}؟
Ja, oder eine Uhrzeit nennen. | Yes, or name a time. | Evet veya bir saat söyle. | نعم، أو اذكر وقتًا.
Kontrollfahrt angefragt. | Inspection drive requested. | Kontrol turu istendi. | تم طلب جولة التفتيش.
{} Ausrufen? | {} Call out? | {} Başlatılsın mı? | {} الإطلاق؟
Ja, ändern, oder später. | Yes, change, or later. | Evet, değiştir veya sonra. | نعم، تغيير، أو لاحقًا.
Ausgerufen. | Called out. | Başlatıldı. | تم الإطلاق.
Eigenmächtig ausrufen? Wird dokumentiert. | Call out on your own authority? It will be documented. | Kendi yetkinle başlatılsın mı? Kayda geçer. | الإطلاق بقرار ذاتي؟ سيتم التوثيق.
Eigenmächtig ausgerufen. | Called out on own authority. | Kendi yetkinle başlatıldı. | أُطلقت بقرار ذاتي.
Keine Telefonnummer hinterlegt. | No phone number stored. | Kayıtlı telefon numarası yok. | لا يوجد رقم هاتف مسجل.
{} anrufen? | Call {}? | {} aransın mı? | الاتصال بـ {}؟
Ich rufe an. | Calling. | Arıyorum. | جارٍ الاتصال.
Anrufen oder anderen Fahrer rufen? | Call or call another driver? | Ara veya başka sürücü çağır? | الاتصال أم استدعاء سائق آخر؟
Anderen Fahrer rufen? | Call another driver? | Başka sürücü çağrılsın mı? | استدعاء سائق آخر؟
Anrufen, anderer Fahrer, oder später. | Call, other driver, or later. | Ara, başka sürücü veya sonra. | اتصال، سائق آخر، أو لاحقًا.
Neuer Fahrer gerufen. | New driver called. | Yeni sürücü çağrıldı. | تم استدعاء سائق جديد.
Ersatzfahrzeug zuweisen? | Assign replacement vehicle? | Yedek araç atansın mı? | تعيين مركبة بديلة؟
Ersatzfahrzeug zugewiesen. | Replacement vehicle assigned. | Yedek araç atandı. | تم تعيين المركبة البديلة.
Fahrer bestimmen? | Choose driver? | Sürücü belirlensin mi? | تحديد السائق؟
Reklamation zugewiesen. | Complaint assigned. | Şikâyet atandı. | تم إسناد الشكوى.
Befund {} | Findings {} | Tespit {} | النتائج {}
Kein Befund | No findings | Tespit yok | لا توجد نتائج
Einsatzleiter: | Operations lead: | Operasyon şefi: | قائد العمليات:
Ja, nein, oder später. | Yes, no, or later. | Evet, hayır veya sonra. | نعم، لا، أو لاحقًا.
Zugestimmt. | Approved. | Onaylandı. | تمت الموافقة.
Grund? Beobachten, Kontrollfahrt abwarten, oder nur Bereitschaft. | Reason? Monitor, wait for inspection drive, or standby only. | Neden? İzle, kontrol turunu bekle veya sadece hazır bekleme. | السبب؟ المراقبة، انتظار جولة التفتيش، أو الاستعداد فقط.
Beobachten, Kontrollfahrt, oder Bereitschaft. | Monitor, inspection drive, or standby. | İzle, kontrol turu veya hazır bekleme. | مراقبة، جولة تفتيش، أو استعداد.
Nein gesendet: {}. | No sent: {}. | Hayır gönderildi: {}. | تم إرسال الرفض: {}.
{}Empfohlen {}. Einsatz vorbereiten? | {}Recommended {}. Prepare operation? | {}Önerilen {}. Operasyon hazırlansın mı? | {}موصى به {}. تجهيز العملية؟
Als gelesen markiert. | Marked as read. | Okundu olarak işaretlendi. | عُلّم كمقروء.
{}Einsatzleiter den Einsatz für {} empfehlen? | {}Recommend the operation for {} to the operations lead? | {}Operasyon şefine {} için operasyon önerilsin mi? | {}التوصية لقائد العمليات بالعملية لـ {}؟
Dort ist schon alles gerufen oder angefragt. | Everything there is already called or requested. | Orada her şey zaten çağrıldı veya istendi. | كل شيء هناك مستدعى أو مطلوب بالفعل.
Empfehlung für {} senden? | Send recommendation for {}? | {} için öneri gönderilsin mi? | إرسال التوصية لـ {}؟
Empfehlung gesendet. | Recommendation sent. | Öneri gönderildi. | تم إرسال التوصية.
{} {}. Zusagen? | {} {}. Accept? | {} {}. Kabul ediyor musun? | {} {}. قبول؟
Zusagen, nicht verfügbar, oder später. | Accept, not available, or later. | Kabul, müsait değil veya sonra. | قبول، غير متاح، أو لاحقًا.
Zugesagt. | Accepted. | Kabul edildi. | تم القبول.
Als nicht verfügbar melden? | Report as not available? | Müsait değil olarak bildirilsin mi? | الإبلاغ بعدم التوفر؟
Die Leitung ist informiert. | Management has been informed. | Yönetime bilgi verildi. | تم إبلاغ الإدارة.
Bestätigen? | Confirm? | Onaylansın mı? | تأكيد؟
Bestätigt. | Confirmed. | Onaylandı. | تم التأكيد.
Fahr als Nächstes dorthin zurück. | Drive back there next. | Sıradaki olarak oraya geri dön. | عد إلى هناك تاليًا.
Nächstes Objekt: {}. | Next property: {}. | Sıradaki mülk: {}. | العقار التالي: {}.
{}Nächstes Objekt, {} von {}: {}, {}. | {}Next property, {} of {}: {}, {}. | {}Sıradaki mülk, {} / {}: {}, {}. | {}العقار التالي، {} من {}: {}، {}.
Schlüsselobjekt{}. | Key property{}. | Anahtarlı mülk{}. | عقار بمفتاح{}.
Wird kontrolliert. | Will be inspected. | Kontrol edilecek. | سيتم فحصه.
Frist {}.{} | Deadline {}.{} | Son saat {}.{} | الموعد النهائي {}.{}
Foto auf dem Bildschirm. | Photo on the screen. | Fotoğraf ekranda. | الصورة على الشاشة.
Achtung, Reklamation vom letzten Einsatz: {}.{} | Attention, complaint from the last operation: {}.{} | Dikkat, son operasyondan şikâyet: {}.{} | انتباه، شكوى من العملية الأخيرة: {}.{}
Danach kommt ein Schlüsselobjekt: {}. | After that comes a key property: {}. | Sonra anahtarlı bir mülk geliyor: {}. | بعد ذلك يأتي عقار بمفتاح: {}.
Flächen hören? | Hear the areas? | Alanları dinlemek ister misin? | سماع المساحات؟
Achtest du diesmal darauf? | Will you pay attention this time? | Bu sefer dikkat edecek misin? | هل ستنتبه هذه المرة؟
Danke. Danach den Nachweis erfassen. | Thanks. Then record the proof. | Teşekkürler. Sonra kanıtı kaydet. | شكرًا. بعد ذلك سجّل الإثبات.
Bestätigt. Die Route steht auf dem Bildschirm. | Confirmed. The route is on the screen. | Onaylandı. Rota ekranda. | تم التأكيد. المسار على الشاشة.
Ist jemand am Streuplatz? | Is someone at the grit yard? | Tuz deposunda biri var mı? | هل يوجد أحد في ساحة المواد؟
Ja, sobald jemand dort ist, oder später. | Yes, as soon as someone is there, or later. | Evet, biri orada olunca, veya sonra. | نعم، بمجرد وجود أحد هناك، أو لاحقًا.
Fahrer weiß Bescheid. | Driver knows. | Sürücü biliyor. | السائق على علم.
Gespräch vereinbaren? Ich öffne die Details. | Arrange a talk? I'll open the details. | Görüşme ayarlansın mı? Ayrıntıları açıyorum. | ترتيب حديث؟ سأفتح التفاصيل.
Ist das Gespräch vereinbart? | Is the talk arranged? | Görüşme ayarlandı mı? | هل تم ترتيب الحديث؟
Vermerkt. | Noted. | Not edildi. | تم التسجيل.
Am Bildschirm öffnen? | Open on the screen? | Ekranda açılsın mı? | الفتح على الشاشة؟
Ist offen. | It's open. | Açık. | مفتوح.
Nummer oder Stichwort. | Number or keyword. | Numara veya anahtar kelime. | رقم أو كلمة.
Erledigt: | Done: | Bitti: | منجز:
Das Formular ist offen, bitte am Bildschirm abschließen. | The form is open, please finish on the screen. | Form açık, lütfen ekranda tamamla. | النموذج مفتوح، يرجى الإكمال على الشاشة.
Objekt-Hinweise sind stumm. Ich sage nur noch die Adresse. | Property notes are muted. I'll only say the address. | Mülk notları kapalı. Sadece adresi söyleyeceğim. | ملاحظات العقار مكتومة. سأقول العنوان فقط.
Objekt-Hinweise sind wieder an. | Property notes are on again. | Mülk notları yeniden açık. | ملاحظات العقار مفعّلة مجددًا.
Es ist kein Nachladen gemeldet. | No reload has been reported. | Yeniden yükleme bildirilmedi. | لم يتم الإبلاغ عن إعادة تحميل.
Nachgeladen, weiter. | Reloaded, continue. | Yeniden yüklendi, devam. | تمت إعادة التحميل، استمر.
Nachladen geht nur während der Tour. | Reloading is only possible during the route. | Yeniden yükleme sadece tur sırasında olur. | إعادة التحميل ممكنة فقط أثناء الجولة.
Ist schon gemeldet. Sag „nachgeladen“, wenn du wieder voll bist. | Already reported. Say "reloaded" when you are full again. | Zaten bildirildi. Yeniden dolunca "yeniden yüklendi" de. | تم الإبلاغ بالفعل. قل "تمت إعادة التحميل" عندما تمتلئ مجددًا.
Dem Einsatzleiter melden: Streugut leer, du kommst zum Nachladen? | Tell the operations lead: grit empty, you're coming to reload? | Operasyon şefine bildirilsin mi: malzeme bitti, yeniden yüklemeye geliyorsun? | إبلاغ قائد العمليات: مواد النثر فارغة وأنت قادم لإعادة التحميل؟
Soforthilfe an Zentrale und Einsatzleiter senden? Bei Verletzten zuerst 112. | Send emergency help to dispatch and operations lead? If anyone is injured, call 112 first. | Merkeze ve operasyon şefine acil yardım gönderilsin mi? Yaralı varsa önce 112. | إرسال طلب مساعدة فورية إلى المركز وقائد العمليات؟ في حال وجود مصابين اتصل بـ 112 أولًا.
Hindernis melden ist offen. Grund und Foto am Bildschirm. | Report obstacle is open. Reason and photo on the screen. | Engel bildirimi açık. Neden ve fotoğraf ekranda. | الإبلاغ عن عائق مفتوح. السبب والصورة على الشاشة.
Erst die Reklamation vom letzten Einsatz bestätigen. Sag: ich achte darauf. | First confirm the complaint from the last operation. Say: I'll pay attention. | Önce son operasyondaki şikâyeti onayla. De ki: dikkat edeceğim. | أكّد أولًا شكوى العملية الأخيرة. قل: سأنتبه.
Nachweis ist offen. Foto am Bildschirm. | Proof is open. Photo on the screen. | Kanıt açık. Fotoğraf ekranda. | الإثبات مفتوح. الصورة على الشاشة.
Danke. | Thanks. | Teşekkürler. | شكرًا.
Schaden melden ist offen. | Report damage is open. | Hasar bildirimi açık. | الإبلاغ عن ضرر مفتوح.
Als Geschäftsführung kann ich für dich nur vorlesen. | As management, I can only read out for you. | Genel müdürlük olarak sana sadece okuyabilirim. | بصفتك من الإدارة العليا يمكنني القراءة لك فقط.
{} {} schon gerufen oder angefragt. | {} {} already called or requested. | {} {} zaten çağrıldı veya istendi. | {} {} مستدعاة أو مطلوبة بالفعل.
Für welchen Standort? Sag zum Beispiel: Einsatz empfehlen für | For which depot? Say for example: Recommend operation for | Hangi şube için? Örneğin de ki: Operasyon öner | لأي فرع؟ قل مثلًا: أوصِ بالعملية لـ
Empfehlung für {} an {} senden? | Send recommendation for {} to {}? | {} için öneri {} kişisine gönderilsin mi? | إرسال التوصية لـ {} إلى {}؟
Einschätzung {} an die Gebietsleitung. | Assessment {} sent to area management. | Değerlendirme {} bölge yönetimine. | التقييم {} إلى إدارة المنطقة.
ist offen. | is open. | açık. | مفتوح.
Assistent Schneemann aktivieren | Turn on Snowman assistant | Kardan Adam asistanını aç | تفعيل المساعد رجل الثلج
Assistent Schneemann | Snowman assistant | Kardan Adam asistanı | المساعد رجل الثلج
Tippen, z. B. Wie viele Touren sind draußen? | Type, e.g. How many routes are out? | Yaz, örn. Kaç tur dışarıda? | اكتب، مثلًا: كم جولة في الخارج؟
An Schneemann | To Snowman | Kardan Adam'a | إلى رجل الثلج
Sprechtempo | Speaking speed | Konuşma hızı | سرعة الكلام
Schneemann | Snowman | Kardan Adam | رجل الثلج
Beenden | Stop | Kapat | إيقاف
Später | Later | Sonra | لاحقًا
Nochmal | Again | Tekrar | مرة أخرى
Tempo | Speed | Hız | السرعة
Objekt-Hinweise vorlesen | Read out property notes | Mülk notlarını oku | قراءة ملاحظات العقار
Objekt-Hinweise stumm. | Property notes muted. | Mülk notları kapalı. | ملاحظات العقار مكتومة.
Objekt-Hinweise an. | Property notes on. | Mülk notları açık. | ملاحظات العقار مفعّلة.
später | later | sonra | لاحقًا
So schnell spreche ich jetzt. | This is how fast I speak now. | Artık bu hızda konuşuyorum. | هذه سرعة كلامي الآن.
Demo: Testmeldung auslösen | Demo: trigger test report | Demo: test bildirimi oluştur | تجريبي: إطلاق بلاغ اختباري
Du: | You: | Sen: | أنت:
Schneemann ist aktiv | Snowman is on | Kardan Adam açık | رجل الثلج نشط
Wartet auf deine Antwort | Waiting for your answer | Yanıtını bekliyor | بانتظار ردك
Schneemann spricht | Snowman is speaking | Kardan Adam konuşuyor | رجل الثلج يتحدث
Schneemann hört zu | Snowman is listening | Kardan Adam dinliyor | رجل الثلج يستمع
Schneemann ist bereit | Snowman is ready | Kardan Adam hazır | رجل الثلج جاهز
Schneemann liest vor | Snowman reads aloud | Kardan Adam sesli okuyor | رجل الثلج يقرأ بصوت عالٍ
nur Auskunft | information only | sadece bilgi | معلومات فقط
Eine Meldung. | One report. | Bir bildirim. | بلاغ واحد.
Meldungen. | reports. | bildirim. | بلاغات.
Nichts offen. | Nothing open. | Açık bir şey yok. | لا شيء مفتوح.
Schneemann aktiv{}. {} {} | Snowman on{}. {} {} | Kardan Adam açık{}. {} {} | رجل الثلج نشط{}. {} {}
Dieser Browser kann keine Sprache erkennen. Schneemann liest vor, Antworten bitte unten tippen. Am besten Chrome oder Safari nutzen. | This browser cannot recognise speech. Snowman reads aloud, please type answers below. Chrome or Safari work best. | Bu tarayıcı konuşmayı tanıyamıyor. Kardan Adam sesli okur, yanıtları lütfen aşağıya yaz. En iyisi Chrome veya Safari kullan. | هذا المتصفح لا يتعرف على الكلام. يقرأ رجل الثلج بصوت عالٍ، يرجى كتابة الإجابات في الأسفل. الأفضل استخدام Chrome أو Safari.
Dieser Browser kann nicht vorlesen. | This browser cannot read aloud. | Bu tarayıcı sesli okuyamıyor. | هذا المتصفح لا يستطيع القراءة بصوت عالٍ.
Mikrofon: {}. | Microphone: {}. | Mikrofon: {}. | الميكروفون: {}.
Für das Headset es per Bluetooth mit dem Handy verbinden, dann nimmt das Handy es automatisch. | For the headset, connect it to the phone via Bluetooth, then the phone uses it automatically. | Kulaklık için onu Bluetooth ile telefona bağla, telefon otomatik kullanır. | لسماعة الرأس، صِلها بالهاتف عبر البلوتوث، وسيستخدمها الهاتف تلقائيًا.
Mikrofon freigegeben. Ein verbundenes Bluetooth-Headset nutzt das Handy automatisch. | Microphone allowed. The phone uses a connected Bluetooth headset automatically. | Mikrofona izin verildi. Telefon bağlı Bluetooth kulaklığı otomatik kullanır. | تم السماح بالميكروفون. يستخدم الهاتف سماعة البلوتوث المتصلة تلقائيًا.
Das Mikrofon wurde nicht freigegeben. Schneemann liest trotzdem vor, Antworten bitte unten tippen. | The microphone was not allowed. Snowman still reads aloud, please type answers below. | Mikrofona izin verilmedi. Kardan Adam yine de sesli okur, yanıtları lütfen aşağıya yaz. | لم يُسمح بالميكروفون. سيقرأ رجل الثلج بصوت عالٍ رغم ذلك، يرجى كتابة الإجابات في الأسفل.
Bildschirm bleibt an, solange Schneemann aktiv ist. Mit gesperrtem Handy hört der Browser nicht zu. | The screen stays on while Snowman is on. With a locked phone the browser does not listen. | Kardan Adam açıkken ekran açık kalır. Telefon kilitliyken tarayıcı dinlemez. | تبقى الشاشة مضاءة طالما رجل الثلج نشط. مع قفل الهاتف لا يستمع المتصفح.
Schneemann aus. | Snowman off. | Kardan Adam kapandı. | تم إيقاف رجل الثلج.
Diese Nummer ist nicht freigeschaltet. Bitte bei der Verwaltung melden. | This number is not activated. Please contact the office. | Bu numara etkin değil. Lütfen idareye başvur. | هذا الرقم غير مفعّل. يرجى التواصل مع الإدارة.
Der Code ist falsch oder abgelaufen. Bitte neu anfordern. | The code is wrong or expired. Please request a new one. | Kod yanlış veya süresi dolmuş. Lütfen yenisini iste. | الرمز خاطئ أو منتهي الصلاحية. يرجى طلب رمز جديد.
Zu viele Versuche. Bitte einen Moment warten und erneut versuchen. | Too many attempts. Please wait a moment and try again. | Çok fazla deneme. Lütfen biraz bekle ve tekrar dene. | محاولات كثيرة جدًا. يرجى الانتظار قليلًا والمحاولة مجددًا.
Für diese Nummer ist kein aktiver Zugang hinterlegt. | There is no active access for this number. | Bu numara için aktif erişim yok. | لا يوجد حساب نشط لهذا الرقم.
Keine Verbindung. Bitte Netz prüfen. | No connection. Please check the network. | Bağlantı yok. Lütfen ağı kontrol et. | لا يوجد اتصال. يرجى التحقق من الشبكة.
Unbekannter Fehler | Unknown error | Bilinmeyen hata | خطأ غير معروف
Anmelden | Sign in | Giriş yap | تسجيل الدخول
Mit der Telefonnummer, die die Verwaltung für dich hinterlegt hat. Du bekommst einen Code per SMS. | With the phone number the office has stored for you. You will get a code by SMS. | İdarenin senin için kaydettiği telefon numarasıyla. SMS ile bir kod alacaksın. | برقم الهاتف الذي سجّلته الإدارة لك. ستصلك رسالة SMS برمز.
Telefonnummer | Phone number | Telefon numarası | رقم الهاتف
Code per SMS senden | Send code by SMS | SMS ile kod gönder | أرسل الرمز عبر SMS
Bitte eine vollständige Nummer eingeben. | Please enter a complete number. | Lütfen tam bir numara gir. | يرجى إدخال رقم كامل.
Sende Code … | Sending code … | Kod gönderiliyor … | جارٍ إرسال الرمز …
Code eingeben | Enter code | Kodu gir | أدخل الرمز
Wir haben einen Code an | We have sent a code to | Şu numaraya bir kod gönderdik: | أرسلنا رمزًا إلى
geschickt. | . | . | .
Code aus der SMS | Code from the SMS | SMS'teki kod | الرمز من الرسالة
Andere Nummer oder Code neu senden | Other number or resend code | Başka numara veya kodu yeniden gönder | رقم آخر أو إعادة إرسال الرمز
Bitte den Code aus der SMS eingeben. | Please enter the code from the SMS. | Lütfen SMS'teki kodu gir. | يرجى إدخال الرمز من الرسالة.
Prüfe … | Checking … | Kontrol ediliyor … | جارٍ التحقق …
Kein aktiver Zugang | No active access | Aktif erişim yok | لا يوجد حساب نشط
ohne Anmeldung | without sign-in | girişsiz | بدون تسجيل دخول
Testdaten nur auf diesem Gerät | Test data only on this device | Test verileri sadece bu cihazda | بيانات اختبار على هذا الجهاز فقط
App | App | Uygulama | التطبيق
Backoffice | Backoffice | Backoffice | المكتب الخلفي
Zurücksetzen | Reset | Sıfırla | إعادة الضبط
Wirklich alles zurücksetzen? | Really reset everything? | Gerçekten her şey sıfırlansın mı? | هل تريد فعلًا إعادة ضبط كل شيء؟
Demo Admin | Demo admin | Demo yönetici | مسؤول تجريبي
Nur im Demo-Modus | Demo mode only | Sadece demo modunda | في الوضع التجريبي فقط
Demo gestartet mit Beispieldaten | Demo started with sample data | Demo örnek verilerle başladı | بدأ العرض التجريبي ببيانات نموذجية
Kein Eintrag gefunden | No entry found | Kayıt bulunamadı | لم يُعثر على إدخال
Einsatz abgeschlossen: | Operation closed: | Operasyon kapatıldı: | تم إنهاء العملية:
Im Demo-Modus nicht verfügbar: | Not available in demo mode: | Demo modunda kullanılamaz: | غير متاح في الوضع التجريبي:
Sprache | Language | Dil | اللغة
Sprache wählen | Choose language | Dil seç | اختر اللغة
Sprache gewählt | Language selected | Dil seçildi | تم اختيار اللغة
Gilt für dich auf jedem Gerät. Die Sprache gilt auch für Schneemann. | Applies to you on every device. The language also applies to Snowman. | Her cihazda senin için geçerli. Dil Kardan Adam için de geçerli. | تنطبق عليك على كل جهاز. تنطبق اللغة أيضًا على رجل الثلج.
keine | none | yok | لا يوجد
noch keine | none yet | henüz yok | لا يوجد بعد
noch offen | still open | hâlâ açık | لا يزال مفتوحًا
Alle Touren ({}) ▾ | All routes ({}) ▾ | Tüm turlar ({}) ▾ | جميع الجولات ({}) ▾
Heimatstandort {} | Home depot {} | Ana şube {} | الفرع الأساسي {}
Werkstatt am Standort {} | Workshop at depot {} | {} şubesi atölyesi | ورشة الفرع {}
Streuer und Schild | Spreader and blade | Serpme makinesi ve kürek | ناثرة وشفرة
Handstreuer | Hand spreader | El serpicisi | ناثرة يدوية
frei | free | boş | متاحة
Danach {}? | Afterwards: {}? | Sonra: {}? | بعد ذلك: {}؟
{} starten? | Start {}? | {} başlasın mı? | البدء {}؟
Start um {}? | Start at {}? | Saat {} başlasın mı? | البدء الساعة {}؟
Ausrufen? | Call out? | Başlatılsın mı? | الإطلاق؟
sofort | immediately | hemen | فورًا
jetzt ausrufen | call out now | şimdi başlat | أطلق الآن
{} stimmt zu: {} | {} approves: {} | {} onaylıyor: {} | {} يوافق: {}
{} empfiehlt: {} | {} recommends: {} | {} öneriyor: {} | {} يوصي: {}
An allen Standorten zusammen | Across all depots | Tüm şubelerde | في جميع الفروع
In allen Standorten zusammen | Across all depots | Tüm şubelerde | في جميع الفروع
In {} | In {} | {} içinde | في {}
Einsatzruf | Call-out | Göreve çağrı | استدعاء للعمل
Wo starten: {} | Where to start: {} | Nereden başla: {} | من أين تبدأ: {}
Schneemann aktiv | Snowman on | Kardan Adam açık | رجل الثلج نشط
Schneemann aktiv, nur Auskunft | Snowman on, information only | Kardan Adam açık, sadece bilgi | رجل الثلج نشط، معلومات فقط
nach dem Einsatz | after the operation | operasyondan sonra | بعد العملية
Zustimmen? | Approve? | Onaylansın mı? | الموافقة؟
Es liegt eine Meldung an. | There is one report. | Bir bildirim var. | يوجد بلاغ واحد.
Es liegen {} Meldungen an. | There are {} reports. | {} bildirim var. | توجد {} بلاغات.
Es sind {} Meldungen an. | There are {} reports. | {} bildirim var. | توجد {} بلاغات.
Ich gehe sie mit dir durch. | I'll go through them with you. | Seninle birlikte üzerinden geçeceğim. | سأمر عليها معك.
Davon dringend: {} | Urgent: {} | Acil olanlar: {} | منها عاجلة: {}
Kontrollfahrt angefragt von {}, Start {}, {} Punkte | Inspection drive requested by {}, start {}, {} points | {} kontrol turu istedi, başlangıç {}, {} nokta | طلب {} جولة تفتيش، البدء {}، {} نقاط
{} Fälle | {} cases | {} vaka | {} حالات
{} Punkte | {} points | {} nokta | {} نقاط
neueste zuerst | newest first | en yeni önce | الأحدث أولًا
Schneemann überlegt … | Snowman is thinking … | Kardan Adam düşünüyor … | رجل الثلج يفكر …
Sprachmodell nicht verbunden, Schneemann nutzt die eingebauten Befehle. | Language model not connected, Snowman uses the built-in commands. | Dil modeli bağlı değil, Kardan Adam yerleşik komutları kullanıyor. | النموذج اللغوي غير متصل، رجل الثلج يستخدم الأوامر المدمجة.
Sprachmodell nicht erreichbar, Schneemann nutzt die eingebauten Befehle. | Language model unreachable, Snowman uses the built-in commands. | Dil modeline ulaşılamıyor, Kardan Adam yerleşik komutları kullanıyor. | تعذّر الوصول إلى النموذج اللغوي، رجل الثلج يستخدم الأوامر المدمجة.
Das kann ich hier nicht auslösen. Bitte am Bildschirm. | I can't trigger that here. Please use the screen. | Bunu buradan başlatamıyorum. Lütfen ekranı kullan. | لا أستطيع تنفيذ ذلك هنا. يرجى استخدام الشاشة.
Ausrufen macht der Einsatzleiter am Standort. Für welchen Standort soll ich einen Einsatz empfehlen? | The operations lead calls out. For which location should I recommend an operation? | Göreve çağırmayı operasyon şefi yapar. Hangi lokasyon için görev önereyim? | الاستدعاء يقوم به قائد العمليات. لأي موقع أوصي بعملية؟
Für welchen Standort? | For which location? | Hangi lokasyon için? | لأي موقع؟
`

const T = {}
for (const z of ROH.split('\n')) {
  const p = z.split(' | ')
  if (p.length === 4) T[p[0].trim()] = p.slice(1).map((x) => x.trim())
}
export default T
