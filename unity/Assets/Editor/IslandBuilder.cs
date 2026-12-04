using System;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

public static class IslandBuilder
{
    [Serializable] private class Level { public int version; public int coins; public int seconds; public Entry[] items; }
    [Serializable] private class Entry { public string id; public string kind; public float[] position; public float[] rotation; public float[] scale; public string link; }
    private const string ScenePath = "Assets/Scenes/Ile.unity";

    [MenuItem("Atelier trésor/Générer la scène de démonstration")]
    public static void BuildDemo() { Build(File.ReadAllText("Assets/Island.json")); }

    [MenuItem("Atelier trésor/Importer un niveau JSON")]
    public static void Import()
    {
        string path = EditorUtility.OpenFilePanel("Niveau du laboratoire", "", "json");
        if (!string.IsNullOrEmpty(path) && EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo())
            Build(File.ReadAllText(path), AssetDatabase.GenerateUniqueAssetPath("Assets/Scenes/Niveau.unity"));
    }

    private static Vector3 Vec(float[] values) { return new Vector3(values[0], values[1], values[2]); }

    private static void Build(string json, string scenePath = ScenePath)
    {
        var level = JsonUtility.FromJson<Level>(json);
        if (level == null || level.version != 1 || level.items == null || level.items.Length > 200 ||
            Array.FindAll(level.items, o => o != null && o.kind == "spawn").Length != 1 ||
            Array.FindAll(level.items, o => o != null && o.kind == "chest").Length != 1 ||
            Array.Exists(level.items, o => o == null || o.position == null || o.position.Length != 3 ||
                o.rotation == null || o.rotation.Length != 3 || o.scale == null || o.scale.Length != 3))
            throw new ArgumentException("Format de niveau invalide.");

        Directory.CreateDirectory("Assets/Scenes");
        Directory.CreateDirectory("Assets/Prefabs");
        Directory.CreateDirectory("Assets/Materials");
        var scene = EditorSceneManager.NewScene(NewSceneSetup.DefaultGameObjects, NewSceneMode.Single);
        Part("Terrain", PrimitiveType.Cylinder, new Vector3(0, -.55f, 0), new Vector3(30, .5f, 30), new Color(.36f,.56f,.29f));
        Part("Sable", PrimitiveType.Cylinder, new Vector3(0, -.9f, 0), new Vector3(33, .3f, 33), new Color(.77f,.60f,.34f));
        Part("Océan", PrimitiveType.Cube, new Vector3(0, -1.3f, 0), new Vector3(100, .1f, 100), new Color(.12f,.46f,.58f));

        var manager = new GameObject("Gestionnaire");
        var rules = manager.AddComponent<GameManager>();
        rules.requiredCoins = level.coins;
        rules.seconds = level.seconds;
        rules.requiredDoors = Array.FindAll(level.items, o => o.kind == "door").Length;
        manager.AddComponent<UIManager>();

        foreach (var o in level.items)
        {
            var root = new GameObject(o.id);
            root.transform.SetPositionAndRotation(Vec(o.position), Quaternion.Euler(Vec(o.rotation)));
            root.transform.localScale = Vec(o.scale);
            if (o.kind == "spawn")
            {
                var body = Part("Corps", PrimitiveType.Capsule, new Vector3(0, .8f, 0), new Vector3(.65f,.7f,.65f), Color.cyan, root.transform);
                UnityEngine.Object.DestroyImmediate(body.GetComponent<Collider>());
                var controller = root.AddComponent<CharacterController>();
                controller.height = 1.5f; controller.radius = .32f; controller.center = new Vector3(0,.78f,0);
                root.AddComponent<PlayerController>();
                var camera = Camera.main;
                if (camera != null) camera.gameObject.AddComponent<CameraFollow>().target = root.transform;
                continue;
            }

            var gold = new Color(1f,.68f,.18f);
            var wood = new Color(.52f,.28f,.15f);
            switch (o.kind)
            {
                case "coin":
                    Part("Pièce", PrimitiveType.Sphere, new Vector3(0,.65f,0), new Vector3(.48f,.48f,.2f), gold, root.transform, false);
                    Trigger(root, new Vector3(1.3f,1.5f,1.3f)); root.AddComponent<Coin>(); break;
                case "key":
                    Part("Clé", PrimitiveType.Cube, new Vector3(0,.75f,0), new Vector3(.67f,.18f,.18f), gold, root.transform, false);
                    Trigger(root, new Vector3(1.3f,1.5f,1.3f)); root.AddComponent<Key>().id = o.link; break;
                case "door":
                    Part("Porte", PrimitiveType.Cube, Vector3.up, new Vector3(1.8f,2,1.1f), wood, root.transform);
                    Trigger(root, new Vector3(2f,2f,2.4f)); root.AddComponent<Door>().id = o.link; break;
                case "chest":
                    Part("Coffre", PrimitiveType.Cube, new Vector3(0,.35f,0), new Vector3(1.3f,.7f,.85f), wood, root.transform, false);
                    Part("Couvercle", PrimitiveType.Cube, new Vector3(0,.73f,0), new Vector3(1.42f,.18f,.9f), gold, root.transform, false);
                    Trigger(root, new Vector3(1.6f,1.5f,1.6f)); root.AddComponent<TreasureChest>(); break;
                case "clue":
                    Part("Poteau", PrimitiveType.Cube, new Vector3(0,.5f,0), new Vector3(.13f,1,.13f), wood, root.transform, false);
                    Part("Panneau", PrimitiveType.Cube, new Vector3(0,1,0), new Vector3(.85f,.45f,.13f), gold, root.transform, false);
                    Trigger(root, new Vector3(1.5f,1.5f,1.5f)); root.AddComponent<Clue>(); break;
                case "tree":
                    Part("Tronc", PrimitiveType.Cylinder, Vector3.up, new Vector3(.3f,1,.3f), wood, root.transform, false);
                    Part("Feuillage", PrimitiveType.Sphere, new Vector3(0,2.4f,0), new Vector3(1.9f,2f,1.9f), new Color(.15f,.44f,.24f), root.transform, false); break;
                case "bridge":
                    for (int i = 0; i < 8; i++) Part("Planche", PrimitiveType.Cube, new Vector3(0,.04f,i*.4f), new Vector3(2.2f,.15f,.38f), wood, root.transform);
                    break;
                case "ruin":
                case "cave":
                    Part("Pilier", PrimitiveType.Cube, new Vector3(-.8f,1,0), new Vector3(.45f,2,.75f), Color.gray, root.transform);
                    Part("Pilier", PrimitiveType.Cube, new Vector3(.8f,1,0), new Vector3(.45f,2,.75f), Color.gray, root.transform);
                    Part("Linteau", PrimitiveType.Cube, new Vector3(0,2,0), new Vector3(2.1f,.55f,.9f), Color.gray, root.transform); break;
                case "house":
                    Part("Maison", PrimitiveType.Cube, new Vector3(0,.8f,0), new Vector3(1.8f,1.6f,1.1f), wood, root.transform); break;
                case "rock":
                    Part("Rocher", PrimitiveType.Sphere, new Vector3(0,.55f,0), new Vector3(1.75f,1.4f,1.5f), Color.gray, root.transform); break;
                default:
                    Part("Mur", PrimitiveType.Cube, new Vector3(0,.75f,0), new Vector3(1.9f,1.5f,1.1f), Color.gray, root.transform); break;
            }
            string prefab = "Assets/Prefabs/" + o.kind + ".prefab";
            if (o.kind.Length < 20 && System.Text.RegularExpressions.Regex.IsMatch(o.kind, "^[a-z]+$") &&
                AssetDatabase.LoadAssetAtPath<GameObject>(prefab) == null)
                PrefabUtility.SaveAsPrefabAsset(root, prefab);
        }
        EditorSceneManager.SaveScene(scene, scenePath);
        var scenes = new System.Collections.Generic.List<EditorBuildSettingsScene>(EditorBuildSettings.scenes);
        if (!scenes.Exists(s => s.path == scenePath)) scenes.Add(new EditorBuildSettingsScene(scenePath, true));
        EditorBuildSettings.scenes = scenes.ToArray();
        AssetDatabase.SaveAssets();
    }

    private static void Trigger(GameObject target, Vector3 size)
    {
        var box = target.AddComponent<BoxCollider>();
        box.isTrigger = true; box.center = Vector3.up * .7f; box.size = size;
        var body = target.AddComponent<Rigidbody>();
        body.isKinematic = true; body.useGravity = false;
    }

    private static GameObject Part(string name, PrimitiveType shape, Vector3 position, Vector3 scale, Color color,
        Transform parent = null, bool solid = true)
    {
        var part = GameObject.CreatePrimitive(shape);
        part.name = name;
        part.transform.SetParent(parent, false);
        part.transform.localPosition = position;
        part.transform.localScale = scale;
        if (!solid) UnityEngine.Object.DestroyImmediate(part.GetComponent<Collider>());
        string path = "Assets/Materials/" + ColorUtility.ToHtmlStringRGB(color) + ".mat";
        var material = AssetDatabase.LoadAssetAtPath<Material>(path);
        if (material == null)
        {
            material = new Material(Shader.Find("Standard")) { color = color };
            AssetDatabase.CreateAsset(material, path);
        }
        part.GetComponent<Renderer>().sharedMaterial = material;
        return part;
    }
}
