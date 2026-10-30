using ImageMagick;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Seed;

/// <summary>
/// Seeds a full bilingual catalog: category tree, materials/fabrics/colors usage,
/// articles with gallery images from <see cref="SeedOptions.DemoImagesPath"/>,
/// specifications, and rich variant combinations for filter coverage.
/// </summary>
public sealed class DemoCatalogSeeder
{
    private const int FullW = 1800;
    private const int FullH = 1200;

    private readonly AppDbContext _db;
    private readonly IImageProcessor _images;
    private readonly SeedOptions _options;
    private readonly ILogger<DemoCatalogSeeder> _logger;

    public DemoCatalogSeeder(
        AppDbContext db,
        IImageProcessor images,
        IOptions<SeedOptions> options,
        ILogger<DemoCatalogSeeder> logger)
    {
        _db = db;
        _images = images;
        _options = options.Value;
        _logger = logger;
    }

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        if (!_options.DemoCatalog)
        {
            _logger.LogInformation("Demo catalog seed skipped (Seed:DemoCatalog=false).");
            return;
        }

        if (await _db.Articles.AnyAsync(cancellationToken))
        {
            _logger.LogInformation("Demo catalog seed skipped (articles already exist).");
            return;
        }

        var imageFiles = LoadImageFiles(_options.DemoImagesPath);
        if (imageFiles.Count == 0)
        {
            _logger.LogWarning(
                "Demo catalog seed skipped: no images in {Path}. Put JPG/PNG/WebP files there and restart.",
                _options.DemoImagesPath);
            return;
        }

        _logger.LogInformation("Seeding demo catalog from {Count} images in {Path}...", imageFiles.Count, _options.DemoImagesPath);

        var cats = await SeedCategoriesAsync(cancellationToken);
        var materials = await _db.Materials.AsNoTracking().OrderBy(m => m.SortOrder).ToListAsync(cancellationToken);
        var fabricMaterials = await _db.FabricMaterials.AsNoTracking().OrderBy(m => m.SortOrder).ToListAsync(cancellationToken);
        var fabrics = await _db.Fabrics.AsNoTracking().OrderBy(f => f.SortOrder).ToListAsync(cancellationToken);
        var colors = await _db.Colors.AsNoTracking().OrderBy(c => c.SortOrder).ToListAsync(cancellationToken);

        if (materials.Count == 0 || fabricMaterials.Count == 0 || fabrics.Count == 0 || colors.Count == 0)
        {
            _logger.LogWarning("Demo catalog seed skipped: materials/fabrics/colors not seeded yet.");
            return;
        }

        var now = DateTime.UtcNow;
        var img = 0;
        string NextImage() => imageFiles[img++ % imageFiles.Count];

        Material M(string mk) => materials.First(x => x.NameMk == mk);
        FabricMaterial Fm(string mk) => fabricMaterials.First(x => x.NameMk == mk);
        Fabric F(string mk) => fabrics.First(x => x.NameMk == mk);
        Color C(string mk) => colors.First(x => x.NameMk == mk);

        // --- Sofas: full fabric-material × fabric × color combos ---
        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "corner-sofas",
            Name: "Аголен кауч Скопје", NameEn: "Skopje Corner Sofa",
            Slug: "skopje-corner-sofa",
            Description: "Просторен аголен кауч со длабоки седишта и отстранливи навлаки. Идеален за семејна дневна соба.",
            DescriptionEn: "Spacious corner sofa with deep seats and removable covers. Ideal for a family living room.",
            Width: 280, Height: 85, Depth: 180, Price: 45990,
            Structure: [M("Даб"), M("МДФ")],
            FabricMats: [Fm("Полиестер"), Fm("Памук"), Fm("Микрофибер")],
            FabricOpts: [F("Кадифе"), F("Букле"), F("Лен ткаенина")],
            ColorOpts: [C("Сива"), C("Беж"), C("Антрацит"), C("Крем")],
            Specs:
            [
                ("Материјал на конструкција", "Structure material", "Даб / МДФ", "Oak / MDF"),
                ("Полнење", "Fill", "HR пена висока густина", "High-density HR foam"),
                ("Гаранција", "Warranty", "2 години", "2 years"),
                ("Монтажа", "Assembly", "Вклучена во градот", "Included in city"),
            ],
            GalleryCount: 3, ComboAxes: ComboAxes.All, PriceStep: 1500), NextImage, now, cancellationToken);

        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "straight-sofas",
            Name: "Тросед Охрид", NameEn: "Ohrid 3-Seater Sofa",
            Slug: "ohrid-3-seater",
            Description: "Класичен тросед со цврста дрвена рамка и меки перници.",
            DescriptionEn: "Classic three-seater with a solid wood frame and soft cushions.",
            Width: 220, Height: 88, Depth: 95, Price: 32990,
            Structure: [M("Орев")],
            FabricMats: [Fm("Волна"), Fm("Полиестер")],
            FabricOpts: [F("Кадифе"), F("Шенил ткаенина")],
            ColorOpts: [C("Сино"), C("Зелена"), C("Бордо")],
            Specs:
            [
                ("Седишта", "Seats", "3", "3"),
                ("Нозе", "Legs", "Дрвени, орев", "Wooden, walnut"),
                ("Гаранција", "Warranty", "3 години", "3 years"),
            ],
            GalleryCount: 2, ComboAxes: ComboAxes.All, PriceStep: 1200), NextImage, now, cancellationToken);

        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "sofa-beds",
            Name: "Кауч-кревет Битола", NameEn: "Bitola Sofa Bed",
            Slug: "bitola-sofa-bed",
            Description: "Дневен кауч што се претвора во кревет за гости со механизам клик-клак.",
            DescriptionEn: "Day sofa that converts into a guest bed with a click-clack mechanism.",
            Width: 200, Height: 90, Depth: 100, Price: 27990,
            Structure: [M("Метал"), M("МДФ")],
            FabricMats: [Fm("Еко-кожа"), Fm("Полиестер")],
            FabricOpts: [F("Еко-кожа ткаенина"), F("Платно")],
            ColorOpts: [C("Црна"), C("Сива"), C("Кафеава")],
            Specs:
            [
                ("Механизам", "Mechanism", "Клик-клак", "Click-clack"),
                ("Димензии на кревет", "Bed size", "140 × 200 см", "140 × 200 cm"),
                ("Носечка способност", "Load capacity", "150 кг", "150 kg"),
            ],
            GalleryCount: 2, ComboAxes: ComboAxes.All, PriceStep: 900), NextImage, now, cancellationToken);

        // --- Armchairs / chairs ---
        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "armchairs",
            Name: "Фотелја Прилеп", NameEn: "Prilep Armchair",
            Slug: "prilep-armchair",
            Description: "Удобна фотелја со широки раце и меко седиште.",
            DescriptionEn: "Comfortable armchair with wide arms and a soft seat.",
            Width: 85, Height: 95, Depth: 90, Price: 14990,
            Structure: [M("Бука")],
            FabricMats: [Fm("Памук"), Fm("Шенил")],
            FabricOpts: [F("Кадифе"), F("Букле")],
            ColorOpts: [C("Крем"), C("Терракота"), C("Маслинеста")],
            Specs:
            [
                ("Тежина", "Weight", "18 кг", "18 kg"),
                ("Гаранција", "Warranty", "2 години", "2 years"),
            ],
            GalleryCount: 2, ComboAxes: ComboAxes.FabricAndColor, PriceStep: 700), NextImage, now, cancellationToken);

        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "dining-chairs",
            Name: "Трпезарска столица Куманово", NameEn: "Kumanovo Dining Chair",
            Slug: "kumanovo-dining-chair",
            Description: "Лесна трпезарска столица со тапацирано седиште.",
            DescriptionEn: "Lightweight dining chair with an upholstered seat.",
            Width: 45, Height: 90, Depth: 52, Price: 4990,
            Structure: [M("Даб"), M("Метал")],
            FabricMats: [Fm("Полиестер")],
            FabricOpts: [F("Твил"), F("Лен ткаенина")],
            ColorOpts: [C("Бела"), C("Црна"), C("Даб"), C("Сива")],
            Specs:
            [
                ("Максимална тежина", "Max load", "120 кг", "120 kg"),
                ("Стакнување", "Stackable", "Не", "No"),
            ],
            GalleryCount: 2, ComboAxes: ComboAxes.All, PriceStep: 250), NextImage, now, cancellationToken);

        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "office-chairs",
            Name: "Канцелариска столица Тетово", NameEn: "Tetovo Office Chair",
            Slug: "tetovo-office-chair",
            Description: "Ергономска канцелариска столица со лумбална поддршка и тркалца.",
            DescriptionEn: "Ergonomic office chair with lumbar support and casters.",
            Width: 65, Height: 120, Depth: 65, Price: 8990,
            Structure: [M("Метал"), M("Пластика")],
            FabricMats: [Fm("Микрофибер"), Fm("Еко-кожа")],
            FabricOpts: [F("Еко-кожа ткаенина"), F("Платно")],
            ColorOpts: [C("Црна"), C("Сива"), C("Сино")],
            Specs:
            [
                ("Регулација", "Adjustment", "Висина и наклон", "Height and tilt"),
                ("Тркалца", "Casters", "Да, за тврд под", "Yes, hard-floor"),
            ],
            GalleryCount: 1, ComboAxes: ComboAxes.All, PriceStep: 400), NextImage, now, cancellationToken);

        // --- Tables: structure materials + colors, fewer fabric axes ---
        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "dining-tables",
            Name: "Трпезарска маса Струмица", NameEn: "Strumica Dining Table",
            Slug: "strumica-dining-table",
            Description: "Масивна трпезарска маса за 6–8 лица со природна текстура на дрво.",
            DescriptionEn: "Solid dining table for 6–8 people with natural wood grain.",
            Width: 180, Height: 76, Depth: 90, Price: 24990,
            Structure: [M("Даб"), M("Орев")],
            FabricMats: [],
            FabricOpts: [],
            ColorOpts: [C("Даб"), C("Орев"), C("Бела")],
            Specs:
            [
                ("Места", "Seats", "6–8", "6–8"),
                ("Дебелина на плоча", "Top thickness", "4 см", "4 cm"),
                ("Заштита", "Finish", "Маслен лак", "Oil varnish"),
            ],
            GalleryCount: 2, ComboAxes: ComboAxes.ColorOnly, PriceStep: 2000,
            CustomDims: true), NextImage, now, cancellationToken);

        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "coffee-tables",
            Name: "Кафе маса Велес", NameEn: "Veles Coffee Table",
            Slug: "veles-coffee-table",
            Description: "Ниска кафе маса со стаклена плоча и метални нозе.",
            DescriptionEn: "Low coffee table with a glass top and metal legs.",
            Width: 110, Height: 42, Depth: 60, Price: 7990,
            Structure: [M("Стакло"), M("Метал")],
            FabricMats: [],
            FabricOpts: [],
            ColorOpts: [C("Црна"), C("Златна"), C("Сребрена")],
            Specs:
            [
                ("Плоча", "Top", "Калено стакло 8 мм", "Tempered glass 8 mm"),
                ("Чистење", "Cleaning", "Со средства за стакло", "Glass cleaner"),
            ],
            GalleryCount: 2, ComboAxes: ComboAxes.ColorOnly, PriceStep: 500), NextImage, now, cancellationToken);

        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "nightstands",
            Name: "Ноќна масичка Гевгелија", NameEn: "Gevgelija Nightstand",
            Slug: "gevgelija-nightstand",
            Description: "Компактна ноќна масичка со фиока и отворена полица.",
            DescriptionEn: "Compact nightstand with a drawer and an open shelf.",
            Width: 45, Height: 55, Depth: 40, Price: 5990,
            Structure: [M("МДФ"), M("Бор")],
            FabricMats: [],
            FabricOpts: [],
            ColorOpts: [C("Бела"), C("Орев"), C("Антрацит")],
            Specs:
            [
                ("Фиоки", "Drawers", "1", "1"),
                ("Склопување", "Assembly", "Потребно", "Required"),
            ],
            GalleryCount: 1, ComboAxes: ComboAxes.ColorOnly, PriceStep: 300), NextImage, now, cancellationToken);

        // --- Beds ---
        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "double-beds",
            Name: "Брачен кревет Штип", NameEn: "Shtip Double Bed",
            Slug: "shtip-double-bed",
            Description: "Брачен кревет со тапацирано узглавје и опција за складирање.",
            DescriptionEn: "Double bed with an upholstered headboard and optional storage.",
            Width: 180, Height: 110, Depth: 210, Price: 38990,
            Structure: [M("МДФ"), M("Метал")],
            FabricMats: [Fm("Полиестер"), Fm("Памук")],
            FabricOpts: [F("Кадифе"), F("Лен ткаенина"), F("Букле")],
            ColorOpts: [C("Сива"), C("Беж"), C("Сино")],
            Specs:
            [
                ("Големина на душек", "Mattress size", "160 × 200 см", "160 × 200 cm"),
                ("Складирање", "Storage", "Опционално", "Optional"),
                ("Гаранција", "Warranty", "5 години на рамка", "5 years on frame"),
            ],
            GalleryCount: 3, ComboAxes: ComboAxes.All, PriceStep: 1800), NextImage, now, cancellationToken);

        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "kids-beds",
            Name: "Детски кревет Кочани", NameEn: "Kochani Kids Bed",
            Slug: "kochani-kids-bed",
            Description: "Безбеден детски кревет со огради и долен простор за играчки.",
            DescriptionEn: "Safe kids bed with side rails and under-bed toy storage.",
            Width: 90, Height: 80, Depth: 200, Price: 15990,
            Structure: [M("Бор"), M("МДФ")],
            FabricMats: [],
            FabricOpts: [],
            ColorOpts: [C("Бела"), C("Розова"), C("Сино"), C("Ментол")],
            Specs:
            [
                ("Возраст", "Age", "3+", "3+"),
                ("Душек", "Mattress", "Не е вклучен", "Not included"),
            ],
            GalleryCount: 2, ComboAxes: ComboAxes.ColorOnly, PriceStep: 400), NextImage, now, cancellationToken);

        // --- Storage ---
        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "wardrobes",
            Name: "Плакар Кавадарци", NameEn: "Kavadarci Wardrobe",
            Slug: "kavadarci-wardrobe",
            Description: "Трокрилен плакар со шипка, полици и фиоки.",
            DescriptionEn: "Three-door wardrobe with hanging rail, shelves and drawers.",
            Width: 180, Height: 220, Depth: 60, Price: 42990,
            Structure: [M("МДФ"), M("Шперплоча")],
            FabricMats: [],
            FabricOpts: [],
            ColorOpts: [C("Бела"), C("Орев"), C("Антрацит"), C("Даб")],
            Specs:
            [
                ("Врати", "Doors", "3", "3"),
                ("Фиоки", "Drawers", "2", "2"),
                ("Огледало", "Mirror", "Опционално", "Optional"),
            ],
            GalleryCount: 2, ComboAxes: ComboAxes.ColorOnly, PriceStep: 2500), NextImage, now, cancellationToken);

        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "shelves",
            Name: "Полица Ресен", NameEn: "Resen Shelving Unit",
            Slug: "resen-shelving",
            Description: "Отворена полица со прилагодливи нивоа за книги и декор.",
            DescriptionEn: "Open shelving unit with adjustable levels for books and decor.",
            Width: 80, Height: 180, Depth: 35, Price: 9990,
            Structure: [M("Метал"), M("Даб")],
            FabricMats: [],
            FabricOpts: [],
            ColorOpts: [C("Црна"), C("Бела"), C("Даб")],
            Specs:
            [
                ("Полици", "Shelves", "5", "5"),
                ("Носечка способност", "Load per shelf", "25 кг", "25 kg"),
            ],
            GalleryCount: 1, ComboAxes: ComboAxes.ColorOnly, PriceStep: 600), NextImage, now, cancellationToken);

        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "tv-units",
            Name: "ТВ комода Делчево", NameEn: "Delchevo TV Unit",
            Slug: "delchevo-tv-unit",
            Description: "Ниска ТВ комода со кабловски отвори и меки врати.",
            DescriptionEn: "Low TV unit with cable ports and soft-close doors.",
            Width: 160, Height: 50, Depth: 45, Price: 18990,
            Structure: [M("МДФ"), M("Орев")],
            FabricMats: [],
            FabricOpts: [],
            ColorOpts: [C("Орев"), C("Бела"), C("Антрацит")],
            Specs:
            [
                ("Макс. ТВ", "Max TV", "65\"", "65\""),
                ("Врати", "Doors", "2", "2"),
            ],
            GalleryCount: 2, ComboAxes: ComboAxes.ColorOnly, PriceStep: 800), NextImage, now, cancellationToken);

        // --- Outdoor + simple single-variant + inactive ---
        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "outdoor",
            Name: "Надворешен сет Струга", NameEn: "Struga Outdoor Set",
            Slug: "struga-outdoor-set",
            Description: "Сет од клупа и маса за тераса, отпорен на временски услови.",
            DescriptionEn: "Bench and table set for the terrace, weather resistant.",
            Width: 140, Height: 75, Depth: 70, Price: 21990,
            Structure: [M("Ратан"), M("Метал")],
            FabricMats: [Fm("Полиестер")],
            FabricOpts: [F("Платно")],
            ColorOpts: [C("Беж"), C("Сива"), C("Зелена")],
            Specs:
            [
                ("Отпорност", "Resistance", "UV и дожд", "UV and rain"),
                ("Перници", "Cushions", "Вклучени", "Included"),
            ],
            GalleryCount: 2, ComboAxes: ComboAxes.FabricAndColor, PriceStep: 1000), NextImage, now, cancellationToken);

        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "straight-sofas",
            Name: "Двосед Неготино", NameEn: "Negotino Loveseat",
            Slug: "negotino-loveseat",
            Description: "Компактен двосед за помали дневни соби.",
            DescriptionEn: "Compact loveseat for smaller living rooms.",
            Width: 160, Height: 85, Depth: 90, Price: 19990,
            Structure: [M("Јасен")],
            FabricMats: [Fm("Лен")],
            FabricOpts: [F("Лен ткаенина")],
            ColorOpts: [C("Крем")],
            Specs:
            [
                ("Седишта", "Seats", "2", "2"),
                ("Гаранција", "Warranty", "2 години", "2 years"),
            ],
            GalleryCount: 1, ComboAxes: ComboAxes.None, PriceStep: 0), NextImage, now, cancellationToken);

        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "armchairs",
            Name: "Фотелја архива (неактивна)", NameEn: "Archive Armchair (inactive)",
            Slug: "archive-armchair-inactive",
            Description: "Пример за неактивен артикл што не се прикажува во продавницата.",
            DescriptionEn: "Sample inactive article that is hidden from the shop.",
            Width: 80, Height: 90, Depth: 85, Price: 9990,
            Structure: [M("Метал")],
            FabricMats: [Fm("Кожа")],
            FabricOpts: [F("Еко-кожа ткаенина")],
            ColorOpts: [C("Црна")],
            Specs:
            [
                ("Статус", "Status", "Неактивен", "Inactive"),
            ],
            GalleryCount: 1, ComboAxes: ComboAxes.None, PriceStep: 0,
            IsActive: false), NextImage, now, cancellationToken);

        // Extra budget / premium price extremes for filter testing
        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "dining-chairs",
            Name: "Столица економска Дојран", NameEn: "Dojran Budget Chair",
            Slug: "dojran-budget-chair",
            Description: "Пристапна трпезарска столица за секојдневен оброк.",
            DescriptionEn: "Affordable dining chair for everyday meals.",
            Width: 42, Height: 88, Depth: 50, Price: 2490,
            Structure: [M("Пластика"), M("Метал")],
            FabricMats: [],
            FabricOpts: [],
            ColorOpts: [C("Бела"), C("Црна"), C("Црвена"), C("Жолта")],
            Specs:
            [
                ("Материјал", "Material", "Пластика / метал", "Plastic / metal"),
                ("Стакнување", "Stackable", "Да", "Yes"),
            ],
            GalleryCount: 1, ComboAxes: ComboAxes.ColorOnly, PriceStep: 100), NextImage, now, cancellationToken);

        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "corner-sofas",
            Name: "Премиум аголен кауч Маврово", NameEn: "Mavrovo Premium Corner Sofa",
            Slug: "mavrovo-premium-corner",
            Description: "Премиум аголен кауч со пердувести перници и рачно шиени детали.",
            DescriptionEn: "Premium corner sofa with feather cushions and hand-stitched details.",
            Width: 320, Height: 90, Depth: 200, Price: 89990,
            Structure: [M("Даб"), M("Бука")],
            FabricMats: [Fm("Волна"), Fm("Кожа"), Fm("Памук")],
            FabricOpts: [F("Кадифе"), F("Сатен"), F("Антилопа")],
            ColorOpts: [C("Антрацит"), C("Златна"), C("Слонова коска"), C("Бордо")],
            Specs:
            [
                ("Полнење", "Fill", "Пердуви + пена", "Feathers + foam"),
                ("Гаранција", "Warranty", "5 години", "5 years"),
                ("Производство", "Made", "Македонија", "North Macedonia"),
            ],
            GalleryCount: 3, ComboAxes: ComboAxes.All, PriceStep: 3500), NextImage, now, cancellationToken);

        await AddArticleAsync(new ArticleSeed(
            Cats: cats, CategorySlug: "coffee-tables",
            Name: "Мермерна маса Крушево", NameEn: "Krushevo Marble Table",
            Slug: "krushevo-marble-table",
            Description: "Кафе маса со мермерна плоча и месингани нозе.",
            DescriptionEn: "Coffee table with a marble top and brass legs.",
            Width: 100, Height: 40, Depth: 55, Price: 16990,
            Structure: [M("Мермер"), M("Метал")],
            FabricMats: [],
            FabricOpts: [],
            ColorOpts: [C("Бела"), C("Златна"), C("Црна")],
            Specs:
            [
                ("Плоча", "Top", "Природен мермер", "Natural marble"),
                ("Тежина", "Weight", "45 кг", "45 kg"),
            ],
            GalleryCount: 2, ComboAxes: ComboAxes.ColorOnly, PriceStep: 1200), NextImage, now, cancellationToken);

        await _db.SaveChangesAsync(cancellationToken);
        var articleCount = await _db.Articles.CountAsync(cancellationToken);
        var variantCount = await _db.ArticleVariants.CountAsync(cancellationToken);
        _logger.LogInformation(
            "Demo catalog seeded: {Articles} articles, {Variants} variants.",
            articleCount,
            variantCount);
    }

    private async Task<Dictionary<string, Category>> SeedCategoriesAsync(CancellationToken cancellationToken)
    {
        var bySlug = await _db.Categories.ToDictionaryAsync(c => c.Slug, cancellationToken);

        Category EnsureRoot(string name, string nameEn, string slug, int sort)
        {
            if (bySlug.TryGetValue(slug, out var existing)) return existing;
            var cat = new Category
            {
                Name = name,
                NameEn = nameEn,
                Slug = slug,
                SortOrder = sort,
                IsActive = true,
            };
            _db.Categories.Add(cat);
            bySlug[slug] = cat;
            return cat;
        }

        Category EnsureChild(Category parent, string name, string nameEn, string slug, int sort)
        {
            if (bySlug.TryGetValue(slug, out var existing)) return existing;
            var cat = new Category
            {
                Parent = parent,
                Name = name,
                NameEn = nameEn,
                Slug = slug,
                SortOrder = sort,
                IsActive = true,
            };
            _db.Categories.Add(cat);
            bySlug[slug] = cat;
            return cat;
        }

        var sofas = EnsureRoot("Каучи", "Sofas", "sofas", 0);
        var chairs = EnsureRoot("Столици", "Chairs", "chairs", 1);
        var tables = EnsureRoot("Маси", "Tables", "tables", 2);
        var beds = EnsureRoot("Кревети", "Beds", "beds", 3);
        var storage = EnsureRoot("Складирање", "Storage", "storage", 4);
        var outdoor = EnsureRoot("Надворешен мебел", "Outdoor", "outdoor", 5);

        EnsureChild(sofas, "Аголни каучи", "Corner sofas", "corner-sofas", 0);
        EnsureChild(sofas, "Прави каучи", "Straight sofas", "straight-sofas", 1);
        EnsureChild(sofas, "Кауч-кревети", "Sofa beds", "sofa-beds", 2);
        EnsureChild(chairs, "Трпезарски столици", "Dining chairs", "dining-chairs", 0);
        EnsureChild(chairs, "Фотелји", "Armchairs", "armchairs", 1);
        EnsureChild(chairs, "Канцелариски столици", "Office chairs", "office-chairs", 2);
        EnsureChild(tables, "Трпезарски маси", "Dining tables", "dining-tables", 0);
        EnsureChild(tables, "Кафе маси", "Coffee tables", "coffee-tables", 1);
        EnsureChild(tables, "Ноќни масички", "Nightstands", "nightstands", 2);
        EnsureChild(beds, "Брачни кревети", "Double beds", "double-beds", 0);
        EnsureChild(beds, "Детски кревети", "Kids beds", "kids-beds", 1);
        EnsureChild(storage, "Плакари", "Wardrobes", "wardrobes", 0);
        EnsureChild(storage, "Полици", "Shelves", "shelves", 1);
        EnsureChild(storage, "ТВ комоди", "TV units", "tv-units", 2);

        await _db.SaveChangesAsync(cancellationToken);
        return await _db.Categories.ToDictionaryAsync(c => c.Slug, cancellationToken);
    }

    private async Task AddArticleAsync(
        ArticleSeed seed,
        Func<string> nextImage,
        DateTime now,
        CancellationToken cancellationToken)
    {
        if (!seed.Cats.TryGetValue(seed.CategorySlug, out var category))
        {
            throw new InvalidOperationException($"Missing category slug '{seed.CategorySlug}'.");
        }

        var gallery = new List<ArticleImage>();
        for (var i = 0; i < Math.Max(1, seed.GalleryCount); i++)
        {
            var basePath = await ProcessSourceImageAsync(nextImage(), $"articles/gallery/{seed.Slug}-{i + 1}", cancellationToken);
            gallery.Add(new ArticleImage
            {
                ImgPath = basePath,
                FillColor = "#FFFFFF",
                SortOrder = i,
                CreatedAt = now,
            });
        }

        var article = new Article
        {
            CategoryId = category.Id,
            Name = seed.Name,
            NameEn = seed.NameEn,
            Slug = seed.Slug,
            Description = seed.Description,
            DescriptionEn = seed.DescriptionEn,
            Width = seed.Width,
            Height = seed.Height,
            Depth = seed.Depth,
            Price = seed.Price,
            ImgPath = gallery[0].ImgPath,
            IsActive = seed.IsActive,
            CreatedAt = now,
        };

        foreach (var img in gallery)
        {
            article.Images.Add(img);
        }

        foreach (var m in seed.Structure)
        {
            article.Materials.Add(new ArticleMaterial { MaterialId = m.Id });
        }

        foreach (var fm in seed.FabricMats)
        {
            article.FabricMaterials.Add(new ArticleFabricMaterial { FabricMaterialId = fm.Id });
        }

        foreach (var f in seed.FabricOpts)
        {
            article.Fabrics.Add(new ArticleFabric { FabricId = f.Id });
        }

        foreach (var c in seed.ColorOpts)
        {
            article.Colors.Add(new ArticleColor { ColorId = c.Id });
        }

        foreach (var (keyMk, keyEn, valueMk, valueEn) in seed.Specs)
        {
            article.Attributes.Add(new ArticleAttribute
            {
                Key = keyMk,
                KeyEn = keyEn,
                Value = valueMk,
                ValueEn = valueEn,
            });
        }

        var combos = BuildCombos(seed);
        var skuIndex = 1;
        for (var i = 0; i < combos.Count; i++)
        {
            var (fmId, fId, cId) = combos[i];
            var priceBump = seed.PriceStep * i;
            article.Variants.Add(new ArticleVariant
            {
                Name = null,
                Sku = $"{seed.Slug.ToUpperInvariant().Replace("-", "", StringComparison.Ordinal)}-{skuIndex:D3}",
                CustomSku = null,
                FabricMaterialId = fmId,
                FabricId = fId,
                ColorId = cId,
                CustomPrice = priceBump == 0 ? null : seed.Price + priceBump,
                CustomWidth = seed.CustomDims && i > 0 ? seed.Width + (i * 5) : null,
                CustomHeight = null,
                CustomDepth = seed.CustomDims && i > 0 ? seed.Depth + (i * 2) : null,
                IsActive = true,
                IsDefault = i == 0,
                ImageId = null, // linked after SaveChanges when images have ids
            });
            skuIndex++;
        }

        // Ensure at least one default variant when ComboAxes.None produced a single empty combo.
        if (article.Variants.Count == 0)
        {
            article.Variants.Add(new ArticleVariant
            {
                Sku = $"{seed.Slug.ToUpperInvariant().Replace("-", "", StringComparison.Ordinal)}-001",
                IsActive = true,
                IsDefault = true,
            });
        }

        _db.Articles.Add(article);
        await _db.SaveChangesAsync(cancellationToken);

        // Attach first gallery image to default variant; second image to another variant when present.
        var images = article.Images.OrderBy(i => i.SortOrder).ToList();
        var variants = article.Variants.OrderBy(v => v.Id).ToList();
        if (images.Count > 0 && variants.Count > 0)
        {
            variants[0].ImageId = images[0].Id;
            variants[0].VariantImages.Add(new ArticleVariantImage
            {
                ImageId = images[0].Id,
                SortOrder = 0,
            });
        }

        if (images.Count > 1 && variants.Count > 1)
        {
            variants[1].ImageId = images[1].Id;
            variants[1].VariantImages.Add(new ArticleVariantImage
            {
                ImageId = images[1].Id,
                SortOrder = 0,
            });
        }

        article.ImgPath = images[0].ImgPath;
        await _db.SaveChangesAsync(cancellationToken);
    }

    private static List<(int? Fm, int? F, int? C)> BuildCombos(ArticleSeed seed)
    {
        var fmIds = seed.ComboAxes.HasFlag(ComboAxes.FabricMaterial) && seed.FabricMats.Count > 0
            ? seed.FabricMats.Select(x => (int?)x.Id).ToList()
            : [null];
        var fIds = seed.ComboAxes.HasFlag(ComboAxes.Fabric) && seed.FabricOpts.Count > 0
            ? seed.FabricOpts.Select(x => (int?)x.Id).ToList()
            : [null];
        var cIds = seed.ComboAxes.HasFlag(ComboAxes.Color) && seed.ColorOpts.Count > 0
            ? seed.ColorOpts.Select(x => (int?)x.Id).ToList()
            : [null];

        if (seed.ComboAxes == ComboAxes.None)
        {
            return [(null, null, null)];
        }

        var list = new List<(int?, int?, int?)>();
        foreach (var fm in fmIds)
        foreach (var f in fIds)
        foreach (var c in cIds)
        {
            list.Add((fm, f, c));
        }

        // Cap extreme cartesian products so seed stays fast.
        return list.Count > 36 ? list.Take(36).ToList() : list;
    }

    private async Task<string> ProcessSourceImageAsync(string filePath, string basePath, CancellationToken cancellationToken)
    {
        basePath = basePath.Replace('\\', '/').TrimStart('/');
        await using var composed = ComposeOnWhiteCanvas(filePath);
        await _images.ProcessArticleImageAsync(composed, basePath, cancellationToken);
        return basePath;
    }

    private static MemoryStream ComposeOnWhiteCanvas(string filePath)
    {
        using var source = new MagickImage(filePath);
        source.AutoOrient();
        source.Strip();

        using var canvas = new MagickImage(MagickColors.White, (uint)FullW, (uint)FullH);
        // Contain: fit inside 3:2 without cropping the product.
        var scale = Math.Min((double)FullW / source.Width, (double)FullH / source.Height);
        var w = (uint)Math.Max(1, Math.Round(source.Width * scale));
        var h = (uint)Math.Max(1, Math.Round(source.Height * scale));
        source.Resize(w, h);
        var x = (int)((FullW - (int)w) / 2);
        var y = (int)((FullH - (int)h) / 2);
        canvas.Composite(source, x, y, CompositeOperator.Over);

        var ms = new MemoryStream();
        canvas.Format = MagickFormat.Jpeg;
        canvas.Quality = 90;
        canvas.Write(ms);
        ms.Position = 0;
        return ms;
    }

    private static IReadOnlyList<string> LoadImageFiles(string folder)
    {
        if (string.IsNullOrWhiteSpace(folder) || !Directory.Exists(folder))
        {
            return [];
        }

        var exts = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { ".jpg", ".jpeg", ".png", ".webp" };
        return Directory.EnumerateFiles(folder)
            .Where(f => exts.Contains(Path.GetExtension(f)))
            .OrderBy(f => f, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    [Flags]
    private enum ComboAxes
    {
        None = 0,
        FabricMaterial = 1,
        Fabric = 2,
        Color = 4,
        FabricAndColor = Fabric | Color,
        All = FabricMaterial | Fabric | Color,
        ColorOnly = Color,
    }

    private sealed record ArticleSeed(
        Dictionary<string, Category> Cats,
        string CategorySlug,
        string Name,
        string NameEn,
        string Slug,
        string Description,
        string DescriptionEn,
        decimal Width,
        decimal Height,
        decimal Depth,
        decimal Price,
        IReadOnlyList<Material> Structure,
        IReadOnlyList<FabricMaterial> FabricMats,
        IReadOnlyList<Fabric> FabricOpts,
        IReadOnlyList<Color> ColorOpts,
        IReadOnlyList<(string KeyMk, string KeyEn, string ValueMk, string ValueEn)> Specs,
        int GalleryCount,
        ComboAxes ComboAxes,
        decimal PriceStep,
        bool CustomDims = false,
        bool IsActive = true);
}
