"""
Reproducible Rice Leaf Disease Classification Training Pipeline.
Supports MobileNetV2, EfficientNetB0, and ResNet50 using PyTorch / torchvision.
Exports the trained model to ONNX format for the FastAPI service.
"""
import argparse
import os
from pathlib import Path

def main():
    parser = argparse.ArgumentParser(description="Train Rice Disease Classification Model")
    parser.add_argument("--data-dir", type=str, required=True, help="Path to dataset with train/val/test folders")
    parser.add_argument("--arch", type=str, default="mobilenet_v2", choices=["mobilenet_v2", "efficientnet_b0", "resnet50"])
    parser.add_argument("--epochs", type=int, default=15)
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument("--lr", type=float, default=1e-4)
    parser.add_argument("--output-onnx", type=str, default="../models/rice_model_custom.onnx")
    args = parser.parse_args()

    try:
        import torch
        import torch.nn as nn
        from torch.utils.data import DataLoader
        from torchvision import datasets, models, transforms
    except ImportError:
        print("PyTorch and torchvision are required for training: pip install torch torchvision")
        return

    data_dir = Path(args.data_dir)
    train_tf = transforms.Compose([
        transforms.RandomResizedCrop(224),
        transforms.RandomHorizontalFlip(),
        transforms.RandomRotation(15),
        transforms.ColorJitter(brightness=0.2, contrast=0.2),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])
    val_tf = transforms.Compose([
        transforms.Resize(256),
        transforms.CenterCrop(224),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])

    train_ds = datasets.ImageFolder(data_dir / "train", transform=train_tf)
    val_ds = datasets.ImageFolder(data_dir / "val", transform=val_tf)
    num_classes = len(train_ds.classes)
    print(f"Classes ({num_classes}): {train_ds.classes}")

    train_loader = DataLoader(train_ds, batch_size=args.batch_size, shuffle=True, num_workers=2)
    val_loader = DataLoader(val_ds, batch_size=args.batch_size, shuffle=False, num_workers=2)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    if args.arch == "mobilenet_v2":
        model = models.mobilenet_v2(weights="DEFAULT")
        model.classifier[1] = nn.Linear(model.last_channel, num_classes)
    elif args.arch == "efficientnet_b0":
        model = models.efficientnet_b0(weights="DEFAULT")
        model.classifier[1] = nn.Linear(model.classifier[1].in_features, num_classes)
    else:
        model = models.resnet50(weights="DEFAULT")
        model.fc = nn.Linear(model.fc.in_features, num_classes)

    model = model.to(device)
    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr)

    best_acc = 0.0
    for epoch in range(1, args.epochs + 1):
        model.train()
        for x, y in train_loader:
            x, y = x.to(device), y.to(device)
            optimizer.zero_grad()
            loss = criterion(model(x), y)
            loss.backward()
            optimizer.step()

        model.eval()
        correct, total = 0, 0
        with torch.no_grad():
            for x, y in val_loader:
                x, y = x.to(device), y.to(device)
                preds = model(x).argmax(dim=1)
                correct += (preds == y).sum().item()
                total += y.size(0)
        acc = correct / max(total, 1)
        print(f"Epoch {epoch}/{args.epochs} - Val Accuracy: {acc:.4f}")
        if acc > best_acc:
            best_acc = acc
            dummy = torch.randn(1, 3, 224, 224, device=device)
            torch.onnx.export(model, dummy, args.output_onnx, input_names=["input"], output_names=["output"])
            print(f"  Saved best ONNX model to {args.output_onnx} (acc={best_acc:.4f})")

if __name__ == "__main__":
    main()
