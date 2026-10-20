-- Mebel B2C schema (SQL Server)
--
-- Collation: the database is created with Macedonian_FYROM_90_CI_AS. It is case-insensitive and
-- accent-sensitive and handles Cyrillic, so search, sorting, and the filtered unique indexes on
-- email, slug, and SKU ignore case (Cyrillic included) while letters like ќ and к stay different.
-- The EF Core migration must use the same collation (UseCollation). Decide it before the first
-- migration; changing it later is painful.
--
-- Enum values are stored as tinyint; map them to C# enums.
--   Users.Role:            1 Customer, 2 Admin
--   UserTokens.Type:       1 EmailVerify, 2 PasswordReset, 3 RefreshToken
--   Promotions.DiscountType: 1 Percent, 2 AmountOff (MKD), 3 FixedPrice
--   Promotions.Status:       1 Draft, 2 Active, 3 Inactive
--   Orders.Status:         1 InProcess, 2 Processed, 3 Completed, 4 Canceled
--   Orders.PaymentStatus:  1 Pending, 2 Paid, 3 Failed
--   Orders.PaymentMethod:  1 Card, 2 COD
--   Orders.DeliveryMethod: 1 Pickup, 2 Delivery
--   ReturnRequests.Status: 1 Pending, 2 Approved, 3 Rejected, 4 Completed
--
-- No cascade deletes: every foreign key is NO ACTION (the SQL Server default).
-- EF Core cascades required relationships by default, so configure DeleteBehavior.NoAction on every relationship.
-- All DATETIME2 values are UTC.

CREATE DATABASE Mebel COLLATE Macedonian_FYROM_90_CI_AS;
GO
USE Mebel;
GO

-- ========== USERS ==========
CREATE TABLE Users (
    Id                INT IDENTITY PRIMARY KEY,
    Email             NVARCHAR(256) NOT NULL,
    PasswordHash      NVARCHAR(512) NOT NULL,
    FirstName         NVARCHAR(100) NOT NULL,   -- asked on the register form
    LastName          NVARCHAR(100) NOT NULL,   -- asked on the register form
    Phone             NVARCHAR(30)  NULL,
    Role              TINYINT       NOT NULL DEFAULT 1,
    PreferredLanguage NVARCHAR(5)   NOT NULL DEFAULT 'en',   -- the app always sets it explicitly
    EmailVerified     BIT           NOT NULL DEFAULT 0,
    EmailVerifiedAt   DATETIME2     NULL,
    IsActive          BIT           NOT NULL DEFAULT 1,
    IsDeleted         BIT           NOT NULL DEFAULT 0,
    FailedLoginCount  INT           NOT NULL CONSTRAINT DF_Users_FailedLoginCount DEFAULT 0,
    LockoutEnd        DATETIME2     NULL,
    IsOrderingBlocked BIT           NOT NULL CONSTRAINT DF_Users_IsOrderingBlocked DEFAULT 0,
    CreatedAt         DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
-- Unique among non-deleted users. A deleted user's email is anonymized, so it is always free to register again.
CREATE UNIQUE INDEX UX_Users_Email ON Users(Email) WHERE IsDeleted = 0;

-- Email verification, password reset and refresh tokens. Only the hash is stored.
-- For refresh tokens, UsedAt is set when the token is rotated or revoked.
CREATE TABLE UserTokens (
    Id        INT IDENTITY PRIMARY KEY,
    UserId    INT           NOT NULL REFERENCES Users(Id),
    Type      TINYINT       NOT NULL,
    TokenHash NVARCHAR(128) NOT NULL,   -- store a hash, never the raw token
    ExpiresAt DATETIME2     NOT NULL,
    UsedAt            DATETIME2     NULL,
    ReplacedByTokenId INT           NULL CONSTRAINT FK_UserTokens_ReplacedBy REFERENCES UserTokens(Id),
    CreatedAt         DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
CREATE UNIQUE INDEX UX_UserTokens_Hash ON UserTokens(TokenHash);
CREATE INDEX IX_UserTokens_User ON UserTokens(UserId, Type);
CREATE INDEX IX_UserTokens_ReplacedBy ON UserTokens(ReplacedByTokenId);

-- Settlements for the "Населено место" dropdown (seeded from a CSV, upserted by Name + Municipality).
CREATE TABLE Settlements (
    Id           INT IDENTITY PRIMARY KEY,
    Name         NVARCHAR(200) NOT NULL,
    Municipality NVARCHAR(200) NULL,
    IsActive     BIT           NOT NULL DEFAULT 1,
    -- Optional per-settlement delivery fee (MKD). NULL = use Settings.DeliveryFee global fallback.
    DeliveryFee  DECIMAL(18,2) NULL
);
CREATE UNIQUE INDEX UX_Settlements_Name ON Settlements(Name, Municipality);

-- Same field set as the checkout form.
CREATE TABLE Addresses (
    Id              INT IDENTITY PRIMARY KEY,
    UserId          INT            NOT NULL REFERENCES Users(Id),
    Label           NVARCHAR(50)   NULL,
    FirstName       NVARCHAR(100)  NOT NULL,
    LastName        NVARCHAR(100)  NOT NULL,
    Phone           NVARCHAR(30)   NOT NULL,   -- international format, e.g. +38970123456
    AdditionalPhone NVARCHAR(30)   NULL,
    SettlementId    INT            NOT NULL REFERENCES Settlements(Id),
    Street          NVARCHAR(300)  NULL,
    StreetNumber    NVARCHAR(20)   NULL,
    BuildingNumber  NVARCHAR(20)   NULL,
    BlockEntrance   NVARCHAR(20)   NULL,
    Apartment       NVARCHAR(20)   NULL,
    IsDefault       BIT            NOT NULL DEFAULT 0
);
CREATE INDEX IX_Addresses_User ON Addresses(UserId);
-- At most one default address per user.
CREATE UNIQUE INDEX UX_Addresses_Default ON Addresses(UserId) WHERE IsDefault = 1;

-- ========== CATALOG ==========
-- Product content is bilingual. Name is the Macedonian text (required, the main one). The English text
-- NameEn / DescriptionEn are nullable English fields (filled by the translation service, editable by admin).
-- If empty, the API falls back to the Macedonian text.
CREATE TABLE Categories (
    Id        INT IDENTITY PRIMARY KEY,
    ParentId  INT           NULL REFERENCES Categories(Id),
    Name      NVARCHAR(200) NOT NULL,
    NameEn    NVARCHAR(200) NULL,
    Slug      NVARCHAR(200) NOT NULL,
    SortOrder INT           NOT NULL DEFAULT 0,
    IsActive  BIT           NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX UX_Categories_Slug ON Categories(Slug);

CREATE TABLE Articles (
    Id            INT IDENTITY PRIMARY KEY,
    CategoryId    INT            NOT NULL REFERENCES Categories(Id),
    Name          NVARCHAR(300)  NOT NULL,
    NameEn        NVARCHAR(300)  NULL,
    Slug          NVARCHAR(300)  NOT NULL,
    Description   NVARCHAR(MAX)  NULL,
    DescriptionEn NVARCHAR(MAX)  NULL,
    ImgPath       NVARCHAR(1000) NULL,
    IsActive      BIT            NOT NULL DEFAULT 1,
    IsDeleted     BIT            NOT NULL DEFAULT 0,   -- deleting an article also deletes all its variants
    CreatedAt     DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt     DATETIME2      NULL
);
-- Unique among non-deleted articles. Whether a deleted article's slug can be used again
-- is decided in the API by Settings.AllowDeletedSlugReuse.
CREATE UNIQUE INDEX UX_Articles_Slug ON Articles(Slug) WHERE IsDeleted = 0;
CREATE INDEX IX_Articles_Category ON Articles(CategoryId) WHERE IsDeleted = 0;

-- Descriptive attributes (material, dimensions text, warranty...), not for stock.
CREATE TABLE ArticleAttributes (
    Id        INT IDENTITY PRIMARY KEY,
    ArticleId INT           NOT NULL REFERENCES Articles(Id),
    [Key]     NVARCHAR(100) NOT NULL,   -- stable key, translated in frontend
    Value     NVARCHAR(300) NOT NULL
);
CREATE INDEX IX_ArticleAttributes_Article ON ArticleAttributes(ArticleId);

-- Fixed option lists for variants, managed by the admin. No free text on variants.
-- Each value has a Macedonian and an English name. The admin types NameMk; NameEn is filled in
-- automatically by the translation service (Azure Translator) and can be edited before saving.
-- If NameEn is empty, the Macedonian name is shown in English too. Values in use can only be deactivated.
CREATE TABLE Colors (
    Id        INT IDENTITY PRIMARY KEY,
    NameMk    NVARCHAR(100) NOT NULL,   -- e.g. Сива
    NameEn    NVARCHAR(100) NULL,       -- e.g. Gray
    HexCode   CHAR(7)       NULL,       -- swatch color, e.g. #808080
    SortOrder INT           NOT NULL DEFAULT 0,
    IsActive  BIT           NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX UX_Colors_NameMk ON Colors(NameMk);

CREATE TABLE Sizes (
    Id        INT IDENTITY PRIMARY KEY,
    NameMk    NVARCHAR(100) NOT NULL,   -- e.g. 200x90 cm
    NameEn    NVARCHAR(100) NULL,
    SortOrder INT           NOT NULL DEFAULT 0,
    IsActive  BIT           NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX UX_Sizes_NameMk ON Sizes(NameMk);

-- Corner side for angled (corner) sofas, e.g. Лево / Left, Десно / Right.
CREATE TABLE Angles (
    Id        INT IDENTITY PRIMARY KEY,
    NameMk    NVARCHAR(100) NOT NULL,
    NameEn    NVARCHAR(100) NULL,
    SortOrder INT           NOT NULL DEFAULT 0,
    IsActive  BIT           NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX UX_Angles_NameMk ON Angles(NameMk);

-- Sellable unit: price and stock live here.
-- IsActive = 0: deactivated (hidden from the shop, can be turned back on).
-- IsDeleted = 1: deleted (gone everywhere; kept only because OrderItems reference it).
CREATE TABLE ArticleVariants (
    Id         INT IDENTITY PRIMARY KEY,
    ArticleId  INT           NOT NULL REFERENCES Articles(Id),
    Sku        NVARCHAR(64)  NOT NULL,
    SizeId     INT           NULL REFERENCES Sizes(Id),
    ColorId    INT           NULL REFERENCES Colors(Id),
    AngleId    INT           NULL REFERENCES Angles(Id),
    Price      DECIMAL(18,2) NOT NULL,
    Stock      INT           NOT NULL DEFAULT 0 CHECK (Stock >= 0),
    IsActive   BIT           NOT NULL DEFAULT 1,
    IsDeleted  BIT           NOT NULL DEFAULT 0,
    RowVersion ROWVERSION    NOT NULL   -- optimistic concurrency: an admin save fails if an order changed the stock meanwhile
);
-- A deleted variant's SKU can be used again.
CREATE UNIQUE INDEX UX_ArticleVariants_Sku ON ArticleVariants(Sku) WHERE IsDeleted = 0;
-- One variant per size/color/angle combination per article (NULLs count as equal here).
CREATE UNIQUE INDEX UX_ArticleVariants_Options ON ArticleVariants(ArticleId, SizeId, ColorId, AngleId) WHERE IsDeleted = 0;
CREATE INDEX IX_ArticleVariants_Article ON ArticleVariants(ArticleId);

-- ========== PROMOTIONS ==========
-- Only Status = Active, non-deleted promotions are shown and applied. Draft and Inactive are hidden.
-- IsLimited = 0: permanent until Status is changed.
-- IsLimited = 1: applies only between StartDate and EndDate.
-- Promotions target articles only. An article can be in only one active promotion at a time,
-- enforced in the API (PromotionConflictService). Limited promotions that have already ended never conflict.
-- FixedPrice sets the price of every variant of the article.
CREATE TABLE Promotions (
    Id            INT IDENTITY PRIMARY KEY,
    Name          NVARCHAR(200)  NOT NULL,
    NameEn        NVARCHAR(200)  NULL,
    ShowAsBanner  BIT            NOT NULL DEFAULT 0,    -- checkbox: show in the home page banner carousel
    ImgPath       NVARCHAR(1000) NULL,                  -- banner image, required when ShowAsBanner = 1
    DiscountType  TINYINT        NOT NULL,
    Value         DECIMAL(18,2)  NOT NULL CHECK (Value > 0),   -- percent, MKD off, or MKD fixed price
    Status        TINYINT        NOT NULL DEFAULT 1,
    IsLimited     BIT            NOT NULL DEFAULT 0,
    StartDate     DATETIME2      NULL,
    EndDate       DATETIME2      NULL,
    IsDeleted     BIT            NOT NULL DEFAULT 0,   -- soft delete: OrderItems.PromotionId references promotions
    CreatedAt     DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt     DATETIME2      NULL,
    CONSTRAINT CK_Promotions_Banner CHECK (ShowAsBanner = 0 OR ImgPath IS NOT NULL),
    CONSTRAINT CK_Promotions_Percent CHECK (DiscountType <> 1 OR Value <= 100),
    CONSTRAINT CK_Promotions_Dates CHECK (
        (IsLimited = 0 AND StartDate IS NULL AND EndDate IS NULL)
        OR (IsLimited = 1 AND StartDate IS NOT NULL AND EndDate IS NOT NULL AND EndDate > StartDate))
);
CREATE INDEX IX_Promotions_Status ON Promotions(Status);

CREATE TABLE PromotionArticles (
    PromotionId INT NOT NULL REFERENCES Promotions(Id),
    ArticleId   INT NOT NULL REFERENCES Articles(Id),
    PRIMARY KEY (PromotionId, ArticleId)
);
CREATE INDEX IX_PromotionArticles_Article ON PromotionArticles(ArticleId);

-- ========== GUEST SESSIONS ==========
-- Guests see their orders through a cookie holding the raw token; only the hash is stored.
-- Lifetime comes from Settings.GuestSessionDays (default 7).
CREATE TABLE GuestSessions (
    Id        INT IDENTITY PRIMARY KEY,
    TokenHash NVARCHAR(128) NOT NULL,
    CreatedAt DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    ExpiresAt DATETIME2     NOT NULL
);
CREATE UNIQUE INDEX UX_GuestSessions_Hash ON GuestSessions(TokenHash);

-- ========== ORDERS ==========
-- Order number format: YYYY-MM-DD-N (digits and dashes only). The date is the store-local date
-- (store time zone from config); N is a per-day counter starting at 1, e.g. 2026-10-18-1, 2026-10-18-2, then 2026-10-19-1.
CREATE TABLE OrderNumberCounters (
    [Date]     DATE NOT NULL PRIMARY KEY,   -- store-local date
    LastNumber INT  NOT NULL
);
-- Inside the order transaction (the row lock is held until commit, so numbers have no gaps or duplicates):
-- UPDATE OrderNumberCounters SET LastNumber = LastNumber + 1 OUTPUT inserted.LastNumber WHERE [Date] = @Today;
-- If no row was updated: INSERT OrderNumberCounters ([Date], LastNumber) VALUES (@Today, 1) and use 1
-- (on a primary key violation from a concurrent insert, run the UPDATE again).

CREATE TABLE Orders (
    Id                INT IDENTITY PRIMARY KEY,
    OrderNumber       NVARCHAR(20)     NOT NULL,
    UserId            INT              NULL REFERENCES Users(Id),   -- NULL = guest
    GuestEmail        NVARCHAR(256)    NULL,
    GuestPhone        NVARCHAR(30)     NULL,
    GuestSessionId    INT              NULL REFERENCES GuestSessions(Id),
    TrackingToken     UNIQUEIDENTIFIER NOT NULL,   -- guest status link; generated in the app with a secure random generator
    Status            TINYINT          NOT NULL DEFAULT 1,
    PaymentStatus     TINYINT          NOT NULL DEFAULT 1,
    PaymentMethod     TINYINT          NOT NULL,
    DeliveryMethod    TINYINT          NOT NULL,
    Subtotal          DECIMAL(18,2)    NOT NULL,
    DiscountTotal     DECIMAL(18,2)    NOT NULL DEFAULT 0,
    DeliveryFee       DECIMAL(18,2)    NOT NULL DEFAULT 0,
    Total             DECIMAL(18,2)    NOT NULL,
    VatRatePercent    DECIMAL(5,2)     NOT NULL DEFAULT 0,   -- snapshot of Settings.VatRatePercent at order time
    VatAmount         DECIMAL(18,2)    NOT NULL DEFAULT 0,   -- VAT included in Total (prices are VAT-inclusive)
    Currency          CHAR(3)          NOT NULL DEFAULT 'MKD',
    -- address snapshot (copied at checkout, not a FK)
    ShipFirstName       NVARCHAR(100)  NULL,
    ShipLastName        NVARCHAR(100)  NULL,
    ShipPhone           NVARCHAR(30)   NULL,
    ShipAdditionalPhone NVARCHAR(30)   NULL,
    ShipSettlement      NVARCHAR(200)  NULL,   -- settlement name at order time
    ShipStreet          NVARCHAR(300)  NULL,
    ShipStreetNumber    NVARCHAR(20)   NULL,
    ShipBuildingNumber  NVARCHAR(20)   NULL,
    ShipBlockEntrance   NVARCHAR(20)   NULL,
    ShipApartment       NVARCHAR(20)   NULL,
    Note              NVARCHAR(1000)   NULL,
    PreferredLanguage NVARCHAR(5)      NOT NULL DEFAULT 'en',   -- the app always sets it explicitly
    IdempotencyKey    UNIQUEIDENTIFIER NULL,
    TermsAcceptedAt   DATETIME2        NULL,
    CreatedAt         DATETIME2        NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt         DATETIME2        NULL,
    CONSTRAINT CK_Orders_Contact CHECK (UserId IS NOT NULL OR (GuestEmail IS NOT NULL AND GuestPhone IS NOT NULL)),
    CONSTRAINT CK_Orders_VatRate CHECK (VatRatePercent >= 0 AND VatRatePercent <= 100)
);
CREATE UNIQUE INDEX UX_Orders_Number ON Orders(OrderNumber);
CREATE UNIQUE INDEX UX_Orders_Token ON Orders(TrackingToken);
CREATE UNIQUE INDEX UX_Orders_IdempotencyKey ON Orders(IdempotencyKey) WHERE IdempotencyKey IS NOT NULL;
CREATE INDEX IX_Orders_User ON Orders(UserId, CreatedAt DESC);
CREATE INDEX IX_Orders_Status ON Orders(Status, CreatedAt DESC);
CREATE INDEX IX_Orders_GuestSession ON Orders(GuestSessionId) WHERE GuestSessionId IS NOT NULL;
-- Used by the payment timeout job: unpaid card orders older than Settings.PaymentTimeoutMinutes.
CREATE INDEX IX_Orders_PendingCard ON Orders(CreatedAt) WHERE PaymentMethod = 1 AND PaymentStatus = 1;

-- Snapshot of everything at purchase time; never join to live price.
CREATE TABLE OrderItems (
    Id               INT IDENTITY PRIMARY KEY,
    OrderId          INT           NOT NULL REFERENCES Orders(Id),
    VariantId        INT           NOT NULL REFERENCES ArticleVariants(Id),
    ArticleName      NVARCHAR(300) NOT NULL,
    ArticleNameEn    NVARCHAR(300) NULL,
    Sku              NVARCHAR(64)  NOT NULL,
    -- option names at order time, in both languages (En empty -> show Mk)
    SizeMk           NVARCHAR(100) NULL,
    SizeEn           NVARCHAR(100) NULL,
    ColorMk          NVARCHAR(100) NULL,
    ColorEn          NVARCHAR(100) NULL,
    AngleMk          NVARCHAR(100) NULL,
    AngleEn          NVARCHAR(100) NULL,
    UnitPrice        DECIMAL(18,2) NOT NULL,
    DiscountAmount   DECIMAL(18,2) NOT NULL DEFAULT 0,   -- per unit
    FinalUnitPrice   DECIMAL(18,2) NOT NULL,
    Quantity         INT           NOT NULL CHECK (Quantity > 0),
    LineTotal        DECIMAL(18,2) NOT NULL,
    PromotionId      INT           NULL REFERENCES Promotions(Id)
);
CREATE INDEX IX_OrderItems_Order ON OrderItems(OrderId);
CREATE INDEX IX_OrderItems_Variant ON OrderItems(VariantId);   -- best-seller analytics

CREATE TABLE OrderHistory (
    Id              INT IDENTITY PRIMARY KEY,
    OrderId         INT            NOT NULL REFERENCES Orders(Id),
    OldStatus       TINYINT        NULL,
    NewStatus       TINYINT        NOT NULL,
    ChangedByUserId INT            NULL REFERENCES Users(Id),   -- NULL = system or guest
    Note            NVARCHAR(500)  NULL,
    CreatedAt       DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME()
);
CREATE INDEX IX_OrderHistory_Order ON OrderHistory(OrderId);

CREATE TABLE Payments (
    Id          INT IDENTITY PRIMARY KEY,
    OrderId     INT           NOT NULL REFERENCES Orders(Id),
    Provider    NVARCHAR(50)  NOT NULL,       -- 'Mock' for now
    ProviderRef NVARCHAR(200) NULL,
    Amount      DECIMAL(18,2) NOT NULL,
    Currency    CHAR(3)       NOT NULL DEFAULT 'MKD',
    Status      TINYINT       NOT NULL,       -- same values as Orders.PaymentStatus
    CreatedAt   DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt   DATETIME2     NULL
);
CREATE INDEX IX_Payments_Order ON Payments(OrderId);
-- Blocks processing the same provider payment twice (e.g. a repeated gateway callback).
CREATE UNIQUE INDEX UX_Payments_ProviderRef ON Payments(Provider, ProviderRef) WHERE ProviderRef IS NOT NULL;

-- Return / complaint requests (logged-in users only, so UserId is required).
-- Allowed only for Completed orders inside ReturnWindowDays; validated in the API.
CREATE TABLE ReturnRequests (
    Id               INT IDENTITY PRIMARY KEY,
    OrderId          INT            NOT NULL REFERENCES Orders(Id),
    OrderItemId      INT            NOT NULL REFERENCES OrderItems(Id),
    UserId           INT            NOT NULL REFERENCES Users(Id),
    Quantity         INT            NOT NULL CHECK (Quantity > 0),
    Reason           NVARCHAR(2000) NOT NULL,
    ImgPath          NVARCHAR(1000) NULL,
    Status           TINYINT        NOT NULL DEFAULT 1,
    AdminNote        NVARCHAR(1000) NULL,
    CreatedAt        DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    ResolvedAt       DATETIME2      NULL,
    ResolvedByUserId INT            NULL REFERENCES Users(Id)
);
CREATE INDEX IX_ReturnRequests_User ON ReturnRequests(UserId, CreatedAt DESC);
CREATE INDEX IX_ReturnRequests_Status ON ReturnRequests(Status, CreatedAt DESC);
CREATE INDEX IX_ReturnRequests_OrderItem ON ReturnRequests(OrderItemId);


-- ========== AUDIT LOG ==========
-- Written by an EF Core SaveChangesInterceptor. No viewer UI in the first build.
CREATE TABLE AuditLog (
    Id         INT IDENTITY PRIMARY KEY,
    UserId     INT            NULL REFERENCES Users(Id),
    CreatedAt  DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    EntityType NVARCHAR(100)  NOT NULL,
    EntityId   NVARCHAR(64)   NOT NULL,
    Action     NVARCHAR(50)   NOT NULL,
    Changes    NVARCHAR(MAX)  NOT NULL   -- JSON old/new field values
);
CREATE INDEX IX_AuditLog_Entity ON AuditLog(EntityType, EntityId);
CREATE INDEX IX_AuditLog_CreatedAt ON AuditLog(CreatedAt);

-- ========== SETTINGS ==========
-- Keys (all editable in the admin Settings modal). They are seeded rows (SettingsSeeder), not table changes:
--   DeliveryFee, FreeDeliveryThreshold, MinimumOrderAmount, VatRatePercent (default 0),
--   CancellationWindowMinutes, ReturnWindowDays, GuestSessionDays (default 7),
--   PaymentTimeoutMinutes (default 30), AllowDeletedSlugReuse (default true),
--   LowStockThreshold (default 5), SellerCompanyName, SellerTaxNumber, SellerAddress,
--   StoreAddress, ContactEmail, ContactPhone
CREATE TABLE Settings (
    [Key]     NVARCHAR(100) PRIMARY KEY,
    Value     NVARCHAR(1000) NOT NULL,
    UpdatedAt DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME()
);

-- ========== ATOMIC STOCK DECREMENT (run inside the order transaction) ==========
-- UPDATE ArticleVariants SET Stock = Stock - @Qty
-- WHERE Id = @VariantId AND Stock >= @Qty AND IsActive = 1 AND IsDeleted = 0;
-- If @@ROWCOUNT = 0 -> roll back the whole order and report out of stock.

-- Hangfire (background jobs) creates its own tables in the HangFire schema; they are not part of this file.
