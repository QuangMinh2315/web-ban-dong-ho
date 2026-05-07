USE basecoresales;
GO

-- Seed data for SQL Server - watch store theme.
-- Safe to run many times because every section uses MERGE by Id.

-- Categories
SET IDENTITY_INSERT dbo.Categories ON;

MERGE dbo.Categories AS target
USING (VALUES
    (1, N'Đồng hồ nam', N'Các mẫu đồng hồ nam chính hãng, lịch lãm và dễ đeo hằng ngày'),
    (2, N'Đồng hồ nữ', N'Các mẫu đồng hồ nữ thanh lịch, nhỏ gọn và sang trọng'),
    (3, N'Đồng hồ đôi', N'Bộ sưu tập đồng hồ cặp đôi phù hợp làm quà tặng'),
    (4, N'Đồng hồ thông minh', N'Các mẫu đồng hồ hybrid có dáng cổ điển và tính năng hiện đại'),
    (5, N'Phụ kiện đồng hồ', N'Dây đeo và phụ kiện chăm sóc đồng hồ'),
    (6, N'Sản phẩm khác', N'Dịch vụ và vật dụng chăm sóc đồng hồ')
) AS source (Id, Name, Description)
ON target.Id = source.Id
WHEN MATCHED THEN
    UPDATE SET Name = source.Name, Description = source.Description
WHEN NOT MATCHED THEN
    INSERT (Id, Name, Description) VALUES (source.Id, source.Name, source.Description);

SET IDENTITY_INSERT dbo.Categories OFF;
GO

-- Product types / movements
SET IDENTITY_INSERT dbo.ProductTypes ON;

MERGE dbo.ProductTypes AS target
USING (VALUES
    (1, N'Automatic', N'Đồng hồ cơ tự động, không cần pin'),
    (2, N'Quartz', N'Đồng hồ pin độ chính xác cao, dễ bảo dưỡng'),
    (3, N'Eco-Drive', N'Đồng hồ sạc năng lượng ánh sáng'),
    (4, N'Solar', N'Đồng hồ sạc bằng năng lượng mặt trời'),
    (5, N'Chronograph', N'Đồng hồ có chức năng bấm giờ thể thao'),
    (6, N'Hybrid', N'Đồng hồ dáng truyền thống có tính năng thông minh'),
    (7, N'Phụ kiện', N'Phụ kiện và vật dụng bảo quản đồng hồ')
) AS source (Id, Name, Description)
ON target.Id = source.Id
WHEN MATCHED THEN
    UPDATE SET Name = source.Name, Description = source.Description
WHEN NOT MATCHED THEN
    INSERT (Id, Name, Description) VALUES (source.Id, source.Name, source.Description);

SET IDENTITY_INSERT dbo.ProductTypes OFF;
GO

-- Brands / manufacturers
SET IDENTITY_INSERT dbo.Manufacturers ON;

MERGE dbo.Manufacturers AS target
USING (VALUES
    (1, N'Rolex', N'Thương hiệu đồng hồ Thụy Sĩ cao cấp'),
    (2, N'Omega', N'Nhà sản xuất đồng hồ Thụy Sĩ nổi tiếng'),
    (3, N'Seiko', N'Thương hiệu đồng hồ Nhật Bản bền bỉ'),
    (4, N'Citizen', N'Thương hiệu Nhật Bản với công nghệ Eco-Drive'),
    (5, N'Orient', N'Đồng hồ cơ Nhật Bản giá tốt'),
    (6, N'Tissot', N'Đồng hồ Thụy Sĩ tầm trung, thanh lịch'),
    (7, N'Longines', N'Đồng hồ Thụy Sĩ cổ điển, sang trọng'),
    (8, N'Casio', N'Đồng hồ thể thao và điện tử bền bỉ'),
    (9, N'Fossil', N'Đồng hồ thời trang và hybrid'),
    (10, N'Garmin', N'Đồng hồ thể thao thông minh'),
    (11, N'Watches Shop', N'Phụ kiện và dịch vụ do cửa hàng phân phối')
) AS source (Id, Name, Description)
ON target.Id = source.Id
WHEN MATCHED THEN
    UPDATE SET Name = source.Name, Description = source.Description
WHEN NOT MATCHED THEN
    INSERT (Id, Name, Description) VALUES (source.Id, source.Name, source.Description);

SET IDENTITY_INSERT dbo.Manufacturers OFF;
GO

-- Colors
SET IDENTITY_INSERT dbo.ProductColors ON;

MERGE dbo.ProductColors AS target
USING (VALUES
    (1, N'Đen'),
    (2, N'Bạc'),
    (3, N'Xanh navy'),
    (4, N'Trắng'),
    (5, N'Vàng gold'),
    (6, N'Nâu'),
    (7, N'Rose gold'),
    (8, N'Xanh lá')
) AS source (Id, Name)
ON target.Id = source.Id
WHEN MATCHED THEN
    UPDATE SET Name = source.Name
WHEN NOT MATCHED THEN
    INSERT (Id, Name) VALUES (source.Id, source.Name);

SET IDENTITY_INSERT dbo.ProductColors OFF;
GO

-- Case sizes / accessory sizes
SET IDENTITY_INSERT dbo.ProductSizes ON;

MERGE dbo.ProductSizes AS target
USING (VALUES
    (1, N'28mm'),
    (2, N'31mm'),
    (3, N'36mm'),
    (4, N'38mm'),
    (5, N'40mm'),
    (6, N'41mm'),
    (7, N'42mm'),
    (8, N'44mm'),
    (9, N'Dây 20mm'),
    (10, N'Tiêu chuẩn')
) AS source (Id, Name)
ON target.Id = source.Id
WHEN MATCHED THEN
    UPDATE SET Name = source.Name
WHEN NOT MATCHED THEN
    INSERT (Id, Name) VALUES (source.Id, source.Name);

SET IDENTITY_INSERT dbo.ProductSizes OFF;
GO

-- Products: names are aligned with the actual watch images in /watches-template.
SET IDENTITY_INSERT dbo.Products ON;

MERGE dbo.Products AS target
USING (VALUES
    (1, N'Rolex Yacht-Master 42 Oysterflex Black', CAST(285000000 AS decimal(18,2)), 5, N'/watches-template/product-feature-16.png', N'Đồng hồ nam dây cao su đen, mặt số đen, viền xoay thể thao và bộ máy automatic.', 1, 1, 1, 1, 7),
    (2, N'Rolex Datejust 36 Black Diamond Bezel', CAST(245000000 AS decimal(18,2)), 4, N'/watches-template/product-j-5.png', N'Đồng hồ nữ dây thép, mặt đen, viền kim cương và lịch ngày tại vị trí 3 giờ.', 2, 1, 1, 1, 3),
    (3, N'Rolex Cosmograph Daytona Steel Black Dial', CAST(398000000 AS decimal(18,2)), 3, N'/watches-template/product-j-3.png', N'Chronograph dây thép, mặt đen ba mặt phụ, phong cách thể thao cao cấp.', 1, 5, 1, 1, 5),
    (4, N'Rolex Daytona Oysterflex Silver Dial', CAST(365000000 AS decimal(18,2)), 4, N'/watches-template/product-feature-24.png', N'Chronograph mặt bạc, dây cao su đen, viền ceramic đen và bố cục ba mặt phụ.', 1, 5, 1, 2, 5),
    (5, N'Rolex Datejust 36 Everose Chocolate Dial', CAST(268000000 AS decimal(18,2)), 6, N'/watches-template/product-j-24.png', N'Đồng hồ nữ demi rose gold, mặt nâu chocolate, số La Mã và lịch ngày.', 2, 1, 1, 7, 3),
    (6, N'Rolex Pearlmaster Gold Diamond Dial', CAST(420000000 AS decimal(18,2)), 3, N'/watches-template/product-j-6.png', N'Đồng hồ nữ vàng gold, mặt khảm nâu, cọc số kim cương và viền đính đá.', 2, 1, 1, 5, 3),
    (7, N'Rolex Datejust 31 Rolesor Champagne', CAST(215000000 AS decimal(18,2)), 7, N'/watches-template/product-j-7.png', N'Đồng hồ nữ demi vàng, mặt champagne, dây Jubilee và thiết kế thanh lịch.', 2, 1, 1, 5, 2),
    (8, N'Rolex Yacht-Master 42 Black Oysterflex', CAST(282000000 AS decimal(18,2)), 5, N'/watches-template/product-j-2.png', N'Phiên bản dây Oysterflex màu đen, vỏ thép, mặt đen dễ phối trang phục.', 1, 1, 1, 1, 7),
    (9, N'Rolex Pearlmaster Yellow Gold Diamond', CAST(438000000 AS decimal(18,2)), 3, N'/watches-template/product-j-6.png', N'Đồng hồ nữ vàng gold, viền kim cương, dây President và mặt nâu sang trọng.', 2, 1, 1, 5, 3),
    (10, N'Rolex Daytona Steel Black Dial 40mm', CAST(392000000 AS decimal(18,2)), 5, N'/watches-template/product-j-3.png', N'Đồng hồ nam chronograph 40mm, dây thép, mặt đen và thang đo tachymeter.', 1, 5, 1, 1, 5),
    (11, N'Rolex Daytona Oysterflex Silver 40mm', CAST(358000000 AS decimal(18,2)), 4, N'/watches-template/product-feature-24.png', N'Mẫu Daytona dây cao su đen, mặt bạc, phù hợp phong cách thể thao sang trọng.', 1, 5, 1, 2, 5),
    (12, N'Rolex Datejust Lady Chocolate Rolesor', CAST(262000000 AS decimal(18,2)), 6, N'/watches-template/product-j-24.png', N'Đồng hồ nữ mặt nâu, demi rose gold, cọc số La Mã và dáng vỏ cổ điển.', 2, 1, 1, 7, 3),
    (13, N'Cặp Rolex Yacht-Master và Datejust Black', CAST(520000000 AS decimal(18,2)), 2, N'/watches-template/product-j-2.png', N'Bộ đôi đồng hồ mặt đen, một mẫu nam thể thao và một mẫu nữ đính kim cương.', 3, 1, 1, 1, 3),
    (14, N'Cặp Rolex Daytona Steel và Datejust Rolesor', CAST(610000000 AS decimal(18,2)), 2, N'/watches-template/product-j-11.png', N'Bộ đôi dành cho cặp đôi thích phong cách thép sáng, thể thao và thanh lịch.', 3, 5, 1, 2, 5),
    (15, N'Cặp Rolex Pearlmaster Gold Couple', CAST(760000000 AS decimal(18,2)), 2, N'/watches-template/product-j-76.png', N'Bộ đôi đồng hồ vàng gold đính đá, phù hợp quà tặng kỷ niệm cao cấp.', 3, 1, 1, 5, 3),
    (16, N'Fossil Hybrid Neutra Black Steel', CAST(5490000 AS decimal(18,2)), 18, N'/watches-template/product-j-11.png', N'Đồng hồ hybrid dáng chronograph, mặt đen, dây thép và hỗ trợ thông báo cơ bản.', 4, 6, 9, 1, 5),
    (17, N'Garmin Vivomove Style Silver', CAST(8990000 AS decimal(18,2)), 14, N'/watches-template/product-j-7.png', N'Đồng hồ hybrid mặt kim truyền thống, hiển thị thông minh ẩn và theo dõi sức khỏe.', 4, 6, 10, 2, 5),
    (18, N'Citizen Hybrid Classic Black', CAST(6900000 AS decimal(18,2)), 16, N'/watches-template/product-j-2.png', N'Đồng hồ dáng cổ điển dây đen, hỗ trợ lịch, báo thức và phong cách tối giản.', 4, 6, 4, 1, 7),
    (19, N'Dây cao su Oysterflex 20mm màu đen', CAST(1250000 AS decimal(18,2)), 28, N'/watches-template/product-j-2.png', N'Dây cao su đen phong cách Oysterflex, phù hợp các mẫu thể thao lug 20mm.', 5, 7, 11, 1, 9),
    (20, N'Dây cao su Daytona Oysterflex 20mm', CAST(1350000 AS decimal(18,2)), 24, N'/watches-template/product-feature-24.png', N'Dây cao su đen dành cho đồng hồ chronograph thể thao, mềm và ôm tay.', 5, 7, 11, 1, 9),
    (21, N'Dây Jubilee demi vàng 20mm', CAST(1890000 AS decimal(18,2)), 15, N'/watches-template/product-j-7.png', N'Dây thép phối vàng kiểu Jubilee, phù hợp đồng hồ dress watch demi.', 5, 7, 11, 5, 9),
    (22, N'Gói vệ sinh đồng hồ thép và dây cao su', CAST(390000 AS decimal(18,2)), 45, N'/watches-template/product-j-11.png', N'Dịch vụ vệ sinh vỏ, mặt kính và dây đeo cho đồng hồ dùng hằng ngày.', 6, 7, 11, 4, 10),
    (23, N'Gói đánh bóng vỏ và dây đồng hồ', CAST(890000 AS decimal(18,2)), 20, N'/watches-template/product-j-6.png', N'Dịch vụ làm sạch và đánh bóng nhẹ vỏ, dây thép, giúp đồng hồ sáng đẹp hơn.', 6, 7, 11, 2, 10),
    (24, N'Khăn lau microfiber cho đồng hồ', CAST(120000 AS decimal(18,2)), 80, N'/watches-template/product-j-24.png', N'Khăn microfiber mềm dùng lau mặt kính, vỏ và dây đồng hồ, hạn chế trầy xước.', 6, 7, 11, 4, 10)
) AS source (Id, Name, Price, Stock, ImageUrl, Description, CategoryId, ProductTypeId, ManufacturerId, ColorId, SizeId)
ON target.Id = source.Id
WHEN MATCHED THEN
    UPDATE SET
        Name = source.Name,
        Price = source.Price,
        Stock = source.Stock,
        ImageUrl = source.ImageUrl,
        Description = source.Description,
        CategoryId = source.CategoryId,
        ProductTypeId = source.ProductTypeId,
        ManufacturerId = source.ManufacturerId,
        ColorId = source.ColorId,
        SizeId = source.SizeId
WHEN NOT MATCHED THEN
    INSERT (Id, Name, Price, Stock, ImageUrl, Description, CategoryId, ProductTypeId, ManufacturerId, ColorId, SizeId)
    VALUES (source.Id, source.Name, source.Price, source.Stock, source.ImageUrl, source.Description, source.CategoryId, source.ProductTypeId, source.ManufacturerId, source.ColorId, source.SizeId);

SET IDENTITY_INSERT dbo.Products OFF;
GO

-- Cleanup from older seed versions.
DELETE FROM dbo.Products
WHERE Id IN (25, 26)
  AND NOT EXISTS (SELECT 1 FROM dbo.OrderDetails WHERE OrderDetails.ProductId = Products.Id);
GO

DELETE FROM dbo.Categories
WHERE Id = 7
  AND NOT EXISTS (SELECT 1 FROM dbo.Products WHERE Products.CategoryId = Categories.Id);
GO
