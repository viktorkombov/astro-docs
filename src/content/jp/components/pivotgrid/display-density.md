



# Angular Pivot Grid の表示密度

**IgxPivotGrid** デザインは[マテリアル デザイン ガイドライン](https://material.io/design)に基づきます。表示[密度](https://material.io/design/layout/applying-density.html)オプションの定義済みセットから選択するオプションを提供します。正しい密度を選択すると、コンテンツの大量との相互作用でユーザー エクスペリエンスを向上できます。


## Angular Pivot Grid 表示密度の例





## 使用方法

上記デモで示されるように、[**IgxPivotGrid**]({environment:angularApiUrl}/classes/igxpivotgridcomponent.html) は 3 つの密度オプション (**compact**、**cosy**、**comfortable**) を提供します。以下のコード スニペットは、[`displayDensity`]({environment:angularApiUrl}/classes/igxpivotgridcomponent.html#displayDensity) を設定する方法を示します。

```html
<igx-pivot-grid #pivotGrid [data]="data" [displayDensity]="'cosy'" >
</igx-pivot-grid>
```

または

```typescript
this.pivotGrid.displayDensity = 'cosy';
```

各オプションを Pivot Grid に反映する方法を紹介します。表示密度オプション間で切り替える際に各 Pivot Grid 要素の高さとそのパディングが変更されます。カスタムの列 [**width**]({environment:angularApiUrl}/classes/igxcolumncomponent.html#width) を適用する場合、左右のパディングより大きくする必要があることに注意してください。
 - **comfortable** - これはデフォルトのグリッド表示密度です。密度が最も低く、行の高さが `50px` です。左と右のパディングが `24px`; 最小列 [`width`]({environment:angularApiUrl}/classes/igxcolumncomponent.html#width) は `80px` です。
 - **cosy** - 中密度で、行の高さは `40px` です。左と右のパディングが `16px` で最小列 [`width`]({environment:angularApiUrl}/classes/igxcolumncomponent.html#width) は `64px` です。
 - **compact** - これは最高密度で行の高さは `32px` です。左と右のパディングが `12px` で最小列 [`width`]({environment:angularApiUrl}/classes/igxcolumncomponent.html#width) は `56px` です。

> [!NOTE]
> 現在サイズはオーバーライド**できません**。

引き続きサンプルを使用して [`displayDensity`]({environment:angularApiUrl}/classes/igxpivotgridcomponent.html#displayDensity) の適用方法について説明します。最初に各密度を切り替えるボタンを追加します。

```html
<div class="density-chooser">
    <igx-buttongroup [values]="displayDensities"></igx-buttongroup>
</div>
```

```typescript
@ViewChild(IgxButtonGroupComponent) public buttonGroup: IgxButtonGroupComponent;
public density = 'compact';
public displayDensities;

public ngOnInit() {
    this.displayDensities = [
        {
            label: 'compact',
            selected: this.density === 'compact',
            togglable: true
        },
        {
            label: 'cosy',
            selected: this.density === 'cosy',
            togglable: true
        },
        {
            label: 'comfortable',
            selected: this.density === 'comfortable',
            togglable: true
        }
    ];
}
```

マークアップを追加します。





最後に密度を適用するためのロジックを実装します。

```typescript
@ViewChild('pivotGrid', { read: IgxPivotGridComponent })
public pivotGrid: IgxPivotGridComponent;

public selectDensity(event) {
    this.density = this.displayDensities[event.index].label;
}
```

[**IgxPivotGrid**]({environment:angularApiUrl}/classes/igxpivotgridcomponent.html) のグリッド行の高さを変更するその他のオプションに [`rowHeight`]({environment:angularApiUrl}/classes/igxpivotgridcomponent.html#rowheight) プロパティがあります。このプロパティと  [`displayDensity`]({environment:angularApiUrl}/classes/igxpivotgridcomponent.html#displayDensity) オプションがグリッドレイアウトにどのように動作に影響するかを以下で確認できます。

以下を確認してください。
 - **rowHeight を指定した場合**、[`displayDensity`]({environment:angularApiUrl}/classes/igxpivotgridcomponent.html#displayDensity) オプションは行の高さに影響**しません**。
 - [`displayDensity`]({environment:angularApiUrl}/classes/igxpivotgridcomponent.html#displayDensity) は、上記の理由により**残りすべてのグリッド要素に影響します**。

サンプル機能を拡張して [`rowHeight`]({environment:angularApiUrl}/classes/igxpivotgridcomponent.html#rowHeight) プロパティを Pivot Grid に追加します。

 ```html
 <igx-pivot-grid #pivotGrid [data]="data" [displayDensity]="density" [rowHeight]="'80px'" width="100%" 
 height="550px" [allowFiltering]="true">
 ..............
 </igx-pivot-grid>
 ```
<div class="divider--half"></div>

## API リファレンス

<div class="divider--half"></div>

* [IgxPivotGridComponent]({environment:angularApiUrl}/classes/igxpivotgridcomponent.html)
* [IgxPivotGridComponent スタイル]({environment:sassApiUrl}/index.html#function-grid-theme)
* [IgxColumnComponent]({environment:angularApiUrl}/classes/igxcolumncomponent.html)

<div class="divider--half"></div>

## その他のリソース

* [Pivot Grid 概要](pivot-grid.md)
* [仮想化とパフォーマンス](virtualization.md)
* [編集](editing.md)
* [ページング](paging.md)
* [フィルタリング](filtering.md)
* [ソート](sorting.md)
* [集計](summaries.md)
* [列のピン固定](column-pinning.md)
* [列のサイズ変更](column-resizing.md)
* [選択](selection.md)
* [検索](search.md)

<div class="divider--half"></div>
コミュニティに参加して新しいアイデアをご提案ください。

* [Ignite UI for Angular **フォーラム** (英語)](https://www.infragistics.com/community/forums/f/ignite-ui-for-angular)
* [Ignite UI for Angular **GitHub** (英語)](https://github.com/IgniteUI/igniteui-angular)
