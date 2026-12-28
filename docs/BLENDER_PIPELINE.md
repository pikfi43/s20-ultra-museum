# Модель: от Blender до браузера

```
blender/registry_source.py   единственный источник правды: названия, описания, источники, смещения
blender/*.py                 геометрия по узлам (shell, display, power, board, audio, optics)
blender/build.py high|low    сборка, проверки, GLB, src/data/PART_REGISTRY.json
scripts/optimize.mjs         KTX2, Meshopt, три бандла: shell, internals, optics
public/models/*.glb          то, что загружает сайт
```

Подготовка окружения (Python 3.11):

    python -m venv .venv
    .venv/Scripts/python -m pip install bpy==4.5.18 pillow
    npm run model

- **Единицы.** В скриптах миллиметры, в GLB метры. X вправо, Y вверх (вид на заднюю панель), Z наружу из задней панели.
- **Метаданные узла:** `part_id`, `part_name`, `system`, `parent_id`, `geometry_status`, `source_reference`, `pivot`, `explode_vector`, `description`.
- **Проверки сборки:** габариты 76,0 × 166,9 × 8,8 мм, уникальность ID, непустая геометрия, заполненные метаданные.
- **Два уровня детализации:** high 156 тысяч треугольников, low 112 тысяч. Low включается в профиле «Скорость».
- **Рендер для проверки:** `python blender/preview.py exploded1 out.png`.

Чтобы изменить путь разборки детали, правьте `EXTRA` в `registry_source.py`, затем `npm run model` и `npm test`: тест проверит, что детали не проходят друг через друга.
